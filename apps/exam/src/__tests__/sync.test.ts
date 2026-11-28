import { describe, expect, it, vi } from 'vitest';
import { CLIENT_TIMING } from '@jee/shared';
import { ApiError } from '../lib/api.js';
import {
  startSyncLoop,
  submitDelayMs,
  submitWithBackoff,
  syncHealth,
  syncOnce,
  syncWithRetry,
  type SyncDeps,
} from '../lib/sync.js';

const deps = (over: Partial<SyncDeps> = {}): SyncDeps => ({
  getSnapshot: () => ({ attemptId: 'a', revision: 5, answers: { q1: 'A' } }),
  getSyncedRevision: () => 0,
  send: vi.fn().mockResolvedValue({ ok: true, revision: 5, stale: false }),
  onResult: vi.fn(),
  now: () => 1_000,
  ...over,
});

describe('syncOnce', () => {
  it('sends full state and reports the acknowledged revision', async () => {
    const send = vi.fn().mockResolvedValue({ ok: true, revision: 5, stale: false });
    const outcome = await syncOnce(deps({ send }));

    expect(outcome).toMatchObject({ status: 'sent', revision: 5, stale: false });
    // Full state, never a diff: the whole answer map on every sync.
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ revision: 5, answers: { q1: 'A' } }),
    );
  });

  it('skips the request entirely when nothing has changed', async () => {
    const send = vi.fn();
    // This is where 30-40% of the event's traffic disappears: students who are
    // reading a question are not generating state to save.
    const outcome = await syncOnce(deps({ send, getSyncedRevision: () => 5 }));

    expect(outcome.status).toBe('skipped');
    expect(send).not.toHaveBeenCalled();
  });

  it('skips when the server is somehow ahead of us', async () => {
    const send = vi.fn();
    const outcome = await syncOnce(deps({ send, getSyncedRevision: () => 9 }));
    expect(outcome.status).toBe('skipped');
    expect(send).not.toHaveBeenCalled();
  });

  it('treats a stale response as success, not failure', async () => {
    const send = vi.fn().mockResolvedValue({ ok: true, revision: 9, stale: true });
    const outcome = await syncOnce(deps({ send }));

    // Anything else here produces a retry storm from 10,000 clients whose only
    // problem is a reordered packet.
    expect(outcome.status).toBe('sent');
    expect(outcome.stale).toBe(true);
  });

  it('reports a network failure without throwing', async () => {
    const send = vi.fn().mockRejectedValue(new Error('offline'));
    const outcome = await syncOnce(deps({ send }));
    expect(outcome).toMatchObject({ status: 'failed', error: 'offline' });
    expect(outcome.stop).toBeFalsy();
  });

  it('stops the loop once the window has closed', async () => {
    const send = vi
      .fn()
      .mockRejectedValue(new ApiError(403, 'window_closed', 'The test window has closed.'));
    const outcome = await syncOnce(deps({ send }));
    // Auto-submit owns the attempt from here; retrying would be noise.
    expect(outcome.stop).toBe(true);
  });
});

describe('syncOnce retryability', () => {
  const failWith = async (error: unknown) =>
    syncOnce(deps({ send: vi.fn().mockRejectedValue(error) }));

  it('marks a network failure retryable', async () => {
    const outcome = await failWith(new Error('offline'));
    expect(outcome.retryable).toBe(true);
  });

  it('marks a 5xx retryable', async () => {
    const outcome = await failWith(new ApiError(503, 'unavailable', 'down'));
    expect(outcome.retryable).toBe(true);
  });

  it('marks a 408 retryable despite the 4xx status', async () => {
    const outcome = await failWith(new ApiError(408, 'timeout', 'timed out'));
    expect(outcome.retryable).toBe(true);
  });

  it('does not retry a server refusal on the merits', async () => {
    // A 4xx does not become true three seconds later; retrying spends a
    // request to be told the same thing.
    const outcome = await failWith(new ApiError(400, 'bad_request', 'malformed'));
    expect(outcome.retryable).toBe(false);
  });

  it('never marks a closed window retryable', async () => {
    const outcome = await failWith(new ApiError(403, 'window_closed', 'closed'));
    expect(outcome.stop).toBe(true);
    expect(outcome.retryable).toBe(false);
  });
});

describe('syncWithRetry', () => {
  it('does not sleep at all when the first attempt lands', async () => {
    const sleep = vi.fn();
    const outcome = await syncWithRetry(deps({ sleep }));
    expect(outcome).toMatchObject({ status: 'sent', attempts: 1 });
    expect(sleep).not.toHaveBeenCalled();
  });

  it('retries on the documented 3/9 schedule', async () => {
    const send = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ ok: true, revision: 5, stale: false });
    const waits: number[] = [];

    const outcome = await syncWithRetry(
      deps({ send, sleep: async (ms) => void waits.push(ms) }),
    );

    expect(outcome).toMatchObject({ status: 'sent', attempts: 3 });
    expect(waits).toEqual([3_000, 9_000]);
  });

  it('gives up after the schedule rather than running into the next tick', async () => {
    const send = vi.fn().mockRejectedValue(new Error('offline'));
    const outcome = await syncWithRetry(deps({ send, sleep: async () => {} }));

    // The next 90 s tick re-sends full state, so nothing is lost by stopping.
    expect(outcome.status).toBe('failed');
    expect(send).toHaveBeenCalledTimes(CLIENT_TIMING.syncRetryBackoffMs.length + 1);
  });

  it('stops immediately on a failure that cannot improve', async () => {
    const send = vi.fn().mockRejectedValue(new ApiError(403, 'window_closed', 'closed'));
    const sleep = vi.fn();
    const outcome = await syncWithRetry(deps({ send, sleep }));

    expect(outcome).toMatchObject({ stop: true, attempts: 1 });
    expect(send).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it('carries the answer given while the previous attempt was failing', async () => {
    let revision = 5;
    let answers: Record<string, string> = { q1: 'A' };
    const send = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ ok: true, revision: 6, stale: false });

    await syncWithRetry(
      deps({
        send,
        getSnapshot: () => ({ attemptId: 'a', revision, answers }),
        // The student answers another question during the backoff.
        sleep: async () => {
          revision = 6;
          answers = { q1: 'A', q2: 'C' };
        },
      }),
    );

    expect(send).toHaveBeenLastCalledWith(
      expect.objectContaining({ revision: 6, answers: { q1: 'A', q2: 'C' } }),
    );
  });

  it('fits its whole schedule well inside one sync interval', () => {
    // The guarantee that a retry sequence can never still be running when the
    // next tick fires.
    const total = CLIENT_TIMING.syncRetryBackoffMs.reduce((a, b) => a + b, 0);
    expect(total).toBeLessThan(CLIENT_TIMING.syncIntervalMs / 2);
  });
});

describe('startSyncLoop', () => {
  it('syncs on entry when asked', async () => {
    vi.useFakeTimers();
    const send = vi.fn().mockResolvedValue({ ok: true, revision: 5, stale: false });
    const stop = startSyncLoop(deps({ send }), { intervalMs: 1_000, immediate: true });

    await vi.advanceTimersByTimeAsync(0);
    expect(send).toHaveBeenCalledTimes(1);

    stop();
    vi.useRealTimers();
  });

  it('never starts a sync while one is still in flight', async () => {
    vi.useFakeTimers();
    let release: (value: { ok: true; revision: number; stale: boolean }) => void = () => {};
    const send = vi.fn().mockImplementation(
      () => new Promise((resolve) => { release = resolve; }),
    );
    const stop = startSyncLoop(deps({ send }), { intervalMs: 1_000 });

    // Three ticks pass while the first request hangs, as it would on the slow
    // network where retries matter most.
    await vi.advanceTimersByTimeAsync(3_500);
    expect(send).toHaveBeenCalledTimes(1);

    release({ ok: true, revision: 5, stale: false });
    await vi.advanceTimersByTimeAsync(1_000);
    expect(send).toHaveBeenCalledTimes(2);

    stop();
    vi.useRealTimers();
  });

  it('halts the interval once the window has closed', async () => {
    vi.useFakeTimers();
    const send = vi.fn().mockRejectedValue(new ApiError(403, 'window_closed', 'closed'));
    const stop = startSyncLoop(deps({ send }), { intervalMs: 1_000 });

    await vi.advanceTimersByTimeAsync(3_500);
    // Not retried, and no further ticks: auto-submit owns the attempt now.
    expect(send).toHaveBeenCalledTimes(1);

    stop();
    vi.useRealTimers();
  });
});

describe('syncHealth', () => {
  it('is fresh just after a sync', () => {
    expect(syncHealth(1_000, 1_000 + 60_000)).toBe('fresh');
  });

  it('turns stale after four minutes', () => {
    expect(syncHealth(0, CLIENT_TIMING.staleSyncWarnMs + 1)).toBe('stale');
  });

  it('reports never when nothing has reached the server yet', () => {
    expect(syncHealth(null, 10_000)).toBe('never');
  });
});

describe('submitWithBackoff', () => {
  it('returns the receipt on the first success', async () => {
    const send = vi.fn().mockResolvedValue({ receipt: 'JEE-1-20261025-123456', alreadySubmitted: false });
    const result = await submitWithBackoff({ send, onAttempt: vi.fn(), sleep: async () => {} });

    expect(result!.receipt).toBe('JEE-1-20261025-123456');
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('retries on the documented 1/2/4/8/16 schedule', async () => {
    const send = vi
      .fn()
      .mockRejectedValueOnce(new Error('timeout'))
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValue({ receipt: 'JEE-1-20261025-000001', alreadySubmitted: false });
    const waits: number[] = [];

    const result = await submitWithBackoff({
      send,
      onAttempt: vi.fn(),
      sleep: async (ms) => {
        waits.push(ms);
      },
    });

    expect(result).not.toBeNull();
    expect(waits).toEqual([1_000, 2_000]);
  });

  it('gives up after the schedule, leaving auto-submit to finish', async () => {
    const send = vi.fn().mockRejectedValue(new Error('offline'));
    const result = await submitWithBackoff({ send, onAttempt: vi.fn(), sleep: async () => {} });

    expect(result).toBeNull();
    expect(send).toHaveBeenCalledTimes(CLIENT_TIMING.submitBackoffMs.length + 1);
  });

  it('stops immediately once the window has closed', async () => {
    const send = vi
      .fn()
      .mockRejectedValue(new ApiError(403, 'window_closed', 'closed'));
    const result = await submitWithBackoff({ send, onAttempt: vi.fn(), sleep: async () => {} });

    expect(result).toBeNull();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('reports a double-submit as success with the original receipt', async () => {
    const send = vi.fn().mockResolvedValue({ receipt: 'JEE-1-20261025-777777', alreadySubmitted: true });
    const result = await submitWithBackoff({ send, onAttempt: vi.fn(), sleep: async () => {} });
    expect(result).toMatchObject({ alreadySubmitted: true });
  });
});

describe('submitDelayMs', () => {
  it('stays inside the jitter window', () => {
    expect(submitDelayMs(() => 0)).toBe(0);
    expect(submitDelayMs(() => 0.999999)).toBeLessThan(CLIENT_TIMING.submitJitterMs);
  });

  it('spreads a cohort across the window rather than bunching it', () => {
    const delays = Array.from({ length: 2_000 }, () => submitDelayMs());
    const buckets = new Set(delays.map((ms) => Math.floor(ms / 5_000)));
    // 45s of jitter across 9 five-second buckets: all of them should see traffic.
    expect(buckets.size).toBe(9);
  });
});
