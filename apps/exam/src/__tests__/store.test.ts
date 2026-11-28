import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AnswerStore } from '../lib/store.js';
import { emptyState, loadState, saveState } from '../lib/idb.js';

/**
 * Local state is the student's protection against a refresh — the server is 90
 * seconds behind by design, and this closes the gap. These tests cover the two
 * properties that matter: a change is persisted, and `revision` only ever
 * moves forward.
 */

describe('AnswerStore', () => {
  let persisted: ReturnType<typeof vi.fn>;
  let store: AnswerStore;

  beforeEach(() => {
    persisted = vi.fn().mockResolvedValue(undefined);
    store = new AnswerStore(emptyState('attempt-1'), persisted, 0);
  });

  it('advances the revision on every change', () => {
    store.setAnswer('q1', 'A');
    expect(store.get().revision).toBe(1);
    store.setAnswer('q1', 'B');
    expect(store.get().revision).toBe(2);
  });

  it('does not advance the revision when nothing changed', () => {
    // This is what lets the sync loop skip the request entirely, which drops
    // 30-40% of the event's traffic.
    store.setAnswer('q1', 'A');
    store.setAnswer('q1', 'A');
    expect(store.get().revision).toBe(1);
  });

  it('advances the revision when an answer is cleared', () => {
    store.setAnswer('q1', 'A');
    store.clearAnswer('q1');
    expect(store.get().revision).toBe(2);
    expect(store.get().answers.q1).toBeUndefined();
  });

  it('persists after the debounce window', async () => {
    store.setAnswer('q21', '12');
    await store.flush();
    expect(persisted).toHaveBeenCalled();
    const saved = persisted.mock.calls.at(-1)![0];
    expect(saved.answers.q21).toBe('12');
  });

  it('coalesces a burst of changes into one write', async () => {
    // A student revising an integer answer digit by digit, or clicking through
    // the four options before settling.
    for (let i = 0; i < 50; i += 1) store.setAnswer('q21', String(i));
    await store.flush();
    expect(persisted).toHaveBeenCalledTimes(1);
    expect(store.get().revision).toBe(50);
  });

  it('never lowers the synced revision when acknowledgements arrive late', () => {
    store.markSynced(10, 1_000);
    store.markSynced(4, 2_000);
    expect(store.get().syncedRevision).toBe(10);
  });

  it('tracks marked-for-review locally without touching the revision', () => {
    store.setAnswer('q1', 'A');
    const before = store.get().revision;
    store.toggleReview('q1');
    expect(store.get().markedForReview).toEqual(['q1']);
    // Marking is a private note, not answer state: it costs no sync.
    expect(store.get().revision).toBe(before);
    store.toggleReview('q1');
    expect(store.get().markedForReview).toEqual([]);
  });

  it('counts only non-blank answers as answered', () => {
    store.setAnswer('q1', 'A');
    store.setAnswer('q2', '   ');
    store.setAnswer('q3', '');
    expect(store.answeredCount()).toBe(1);
  });

  it('reports lengths for the snapshot, not text', () => {
    store.setAnswer('q1', 'B');
    store.setAnswer('q21', '12');
    expect(store.lengths()).toEqual({ q1: 1, q21: 2 });
  });

  it('carries no answer text in the snapshot it sends for flagging', () => {
    store.setAnswer('q21', '12');
    expect(JSON.stringify(store.lengths())).not.toContain('12');
  });

  it('adopts server state only when asked, for a replacement machine', async () => {
    store.adoptServerState({ answers: { q1: 'A' }, revision: 42 });
    await store.flush();
    expect(store.get().answers).toEqual({ q1: 'A' });
    expect(store.get().revision).toBe(42);
    // Already acknowledged, so the next sync is skipped rather than resending.
    expect(store.get().syncedRevision).toBe(42);
  });
});

describe('IndexedDB round trip', () => {
  it('survives a reload: state written is state read back', async () => {
    const store = new AnswerStore(emptyState('attempt-reload'), saveState, 0);
    store.setAnswer('q1', 'C');
    store.setAnswer('q21', '12');
    await store.flush();

    // A new AnswerStore, as a reloaded page would build.
    const restored = await loadState('attempt-reload');
    expect(restored).toBeDefined();
    expect(restored!.answers).toEqual({ q1: 'C', q21: '12' });
    expect(restored!.revision).toBe(2);
  });

  it('keeps the revision across a reload, so the first sync is not ignored', async () => {
    const first = new AnswerStore(emptyState('attempt-rev'), saveState, 0);
    for (let i = 0; i < 7; i += 1) first.setAnswer('q1', `v${i}`);
    await first.flush();

    const restored = await loadState('attempt-rev');
    const second = new AnswerStore(restored!, saveState, 0);
    second.setAnswer('q1', 'next');

    // A reset counter would make the server's `revision <` guard drop this.
    expect(second.get().revision).toBe(8);
  });

  /**
   * What submit relies on when local persistence fails.
   *
   * runSubmit flushes before it sends, and IndexedDB can reject at minute 180
   * for reasons the lobby's storage check cannot predict — quota pressure,
   * eviction, a locked-down machine. Submit treats that as non-fatal and sends
   * `snapshot()` anyway, which is only correct if a rejected write leaves the
   * answers and the revision intact. It does: the state is updated before the
   * write is awaited, so the snapshot is the same whether the write landed or
   * not. If that ever stops being true, submit would start sending stale
   * answers on exactly the machines that are already in trouble.
   */
  it('still reports the current snapshot after a failed write', async () => {
    const failing = vi.fn().mockRejectedValue(new Error('QuotaExceededError'));
    const store = new AnswerStore(emptyState('attempt-quota'), failing, 0);

    store.setAnswer('q1', 'C');
    store.setAnswer('q21', '12');

    await expect(store.flush()).rejects.toThrow('QuotaExceededError');

    expect(store.snapshot()).toEqual({
      attemptId: 'attempt-quota',
      revision: 2,
      answers: { q1: 'C', q21: '12' },
    });

    // And the store is still usable: a student carries on answering, and the
    // next change still advances the revision the sync loop keys on.
    store.setAnswer('q2', 'A');
    expect(store.get().revision).toBe(3);
    expect(store.answeredCount()).toBe(3);

    // That change scheduled another write, which will fail the same way. It is
    // awaited here rather than left to the debounce timer because the store
    // fires scheduled saves as `void this.flush()`, so a rejection on that path
    // is unhandled — real today, and out of scope for this change, but a test
    // that leaves one behind reports a false positive for every later run.
    await expect(store.flush()).rejects.toThrow('QuotaExceededError');
    expect(store.snapshot().revision).toBe(3);
  });
});
