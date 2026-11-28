import { CLIENT_TIMING, type AnswerMap } from '@jee/shared';
import { ApiError } from './api.js';

/**
 * The sync loop. Runs every 90 seconds for three hours on 10,000 machines.
 *
 * Four behaviours here are worth more than they look:
 *
 *  - **Skip when nothing changed.** If `revision` has not advanced since the
 *    last successful sync, the request is not sent at all. Across a cohort this
 *    drops well over half of all traffic — a student reading a question or
 *    working it out on paper is not generating state to save, and on an
 *    objective paper that is most of the three hours.
 *
 *  - **A stale response is success.** The server answers 200 with `stale: true`
 *    when it already holds a newer revision. Treating that as failure would
 *    produce a retry storm from clients whose only problem is a reordered
 *    packet.
 *
 *  - **Retry inside the tick.** A failed sync is retried on a short bounded
 *    backoff rather than waiting a full 90 s for the next tick. The schedule is
 *    sized to finish well inside one interval, so retries can never pile up on
 *    top of the next scheduled sync.
 *
 *  - **One sync at a time.** The loop refuses to start a sync while one is
 *    still in flight. On the slow network where retries matter, a request can
 *    outlive its tick, and without this guard the client would stack concurrent
 *    full-state uploads on a connection that is already struggling.
 */

export interface SyncSnapshot {
  attemptId: string;
  revision: number;
  answers: AnswerMap;
}

export interface SyncOutcome {
  status: 'sent' | 'skipped' | 'failed';
  revision?: number;
  stale?: boolean;
  error?: string;
  /** True when the window has closed and the loop should stop trying. */
  stop?: boolean;
  /** True when another attempt could plausibly succeed. */
  retryable?: boolean;
  /** How many requests this outcome took. Only set by `syncWithRetry`. */
  attempts?: number;
}

export interface SyncDeps {
  getSnapshot: () => SyncSnapshot;
  /** Highest revision the server has acknowledged. */
  getSyncedRevision: () => number;
  send: (payload: SyncSnapshot) => Promise<{ ok: true; revision: number; stale: boolean }>;
  onResult: (outcome: SyncOutcome, at: number) => void;
  now: () => number;
  /** Injectable for tests; defaults to a real timer. */
  sleep?: (ms: number) => Promise<void>;
}

const realSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Whether a failure is worth another request.
 *
 * A 4xx is the server declining on the merits — a closed window, a rejected
 * body, an expired session — and none of those become true three seconds
 * later. Retrying them would spend requests to get the same answer. Network
 * failures and 5xx are the opposite: nothing about the request was wrong, so
 * the next one may well land.
 *
 * 408 is the exception among 4xx: a request timeout is a transport problem
 * wearing a client-error status.
 */
function isRetryable(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true; // Network / parse failure.
  if (error.status === 408) return true;
  return error.status >= 500;
}

export async function syncOnce(deps: SyncDeps): Promise<SyncOutcome> {
  const snapshot = deps.getSnapshot();

  if (snapshot.revision <= deps.getSyncedRevision()) {
    const outcome: SyncOutcome = { status: 'skipped' };
    deps.onResult(outcome, deps.now());
    return outcome;
  }

  try {
    const response = await deps.send(snapshot);
    const outcome: SyncOutcome = {
      status: 'sent',
      revision: response.revision,
      stale: response.stale,
    };
    deps.onResult(outcome, deps.now());
    return outcome;
  } catch (error) {
    // A closed window is not worth retrying: auto-submit has it from here.
    const stop = error instanceof ApiError && error.code === 'window_closed';
    const outcome: SyncOutcome = {
      status: 'failed',
      error: error instanceof Error ? error.message : String(error),
      stop,
      retryable: !stop && isRetryable(error),
    };
    deps.onResult(outcome, deps.now());
    return outcome;
  }
}

/**
 * `syncOnce` with a bounded retry schedule.
 *
 * Each attempt re-reads the snapshot, so a retry carries any answer the student
 * gave while the previous attempt was failing — fresher state, same request.
 *
 * A retry after a response that was lost in transit re-sends a revision the
 * server already holds. That is harmless by construction: the server's
 * `revision < $n` guard makes it a no-op and answers `stale: true`, which this
 * module already treats as success.
 */
export async function syncWithRetry(
  deps: SyncDeps,
  schedule: readonly number[] = CLIENT_TIMING.syncRetryBackoffMs,
): Promise<SyncOutcome> {
  const sleep = deps.sleep ?? realSleep;

  for (let attempt = 0; ; attempt += 1) {
    const outcome = await syncOnce(deps);

    const done =
      outcome.status !== 'failed' || !outcome.retryable || attempt >= schedule.length;
    if (done) return { ...outcome, attempts: attempt + 1 };

    await sleep(schedule[attempt]!);
  }
}

export interface SyncLoopOptions {
  intervalMs?: number;
  /** Sync once on start, under the same in-flight guard as the loop. */
  immediate?: boolean;
}

/** Starts the interval. Returns a function that stops it. */
export function startSyncLoop(deps: SyncDeps, options: SyncLoopOptions = {}): () => void {
  const intervalMs = options.intervalMs ?? CLIENT_TIMING.syncIntervalMs;
  let stopped = false;
  let inFlight = false;
  let timer: ReturnType<typeof setInterval>;

  const halt = (): void => {
    stopped = true;
    clearInterval(timer);
  };

  const run = async (withRetry: boolean): Promise<void> => {
    if (stopped || inFlight) return;
    inFlight = true;
    try {
      const outcome = withRetry ? await syncWithRetry(deps) : await syncOnce(deps);
      if (outcome.stop) halt();
    } finally {
      inFlight = false;
    }
  };

  timer = setInterval(() => void run(true), intervalMs);

  // One more attempt as the tab goes away. Single attempt, not the retry
  // schedule: a hidden tab has its timers throttled, so the backoff waits would
  // not run on time anyway. Best-effort — if it does not land, the last
  // successful sync is still on the server and auto-submit covers it.
  const onHidden = () => {
    if (document.visibilityState === 'hidden') void run(false);
  };
  document.addEventListener('visibilitychange', onHidden);

  // The sync that tells the server a student has started, even if they then
  // read for ten minutes without touching anything.
  if (options.immediate) void run(true);

  return () => {
    halt();
    document.removeEventListener('visibilitychange', onHidden);
  };
}

export type SyncHealth = 'fresh' | 'stale' | 'never';

/**
 * Drives the save indicator. Deliberately coarse: a student does not need a
 * byte counter, they need to know their work is safe, and the only state worth
 * surfacing is "we have not reached the server in a while".
 */
export function syncHealth(lastSyncedAt: number | null, now: number): SyncHealth {
  if (lastSyncedAt === null) return 'never';
  return now - lastSyncedAt > CLIENT_TIMING.staleSyncWarnMs ? 'stale' : 'fresh';
}

export interface SubmitDeps {
  send: () => Promise<{ receipt: string; alreadySubmitted: boolean }>;
  onAttempt: (attempt: number) => void;
  sleep: (ms: number) => Promise<void>;
  schedule?: number[];
}

/**
 * Submit with exponential backoff.
 *
 * If every attempt fails the caller shows "Your answers are saved. We're
 * completing your submission." — which is true, because the last sync is on the
 * server and auto-submit will finalise it ten minutes after the window closes.
 */
export async function submitWithBackoff(
  deps: SubmitDeps,
): Promise<{ receipt: string; alreadySubmitted: boolean } | null> {
  const schedule = deps.schedule ?? CLIENT_TIMING.submitBackoffMs;

  for (let attempt = 0; attempt <= schedule.length; attempt += 1) {
    deps.onAttempt(attempt + 1);
    try {
      return await deps.send();
    } catch (error) {
      // A closed window means auto-submit already owns this attempt.
      if (error instanceof ApiError && error.code === 'window_closed') return null;
      if (attempt === schedule.length) return null;
      await deps.sleep(schedule[attempt]!);
    }
  }
  return null;
}

/**
 * Spreads submission across 45 seconds. 10,000 clients hitting submit at the
 * same instant would be a 10,000-request spike; jittered it is roughly 220/s,
 * which is ordinary traffic.
 */
export function submitDelayMs(random: () => number = Math.random): number {
  return Math.floor(random() * CLIENT_TIMING.submitJitterMs);
}
