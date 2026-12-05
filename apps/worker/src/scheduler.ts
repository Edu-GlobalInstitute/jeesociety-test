import { SERVER_TIMING, CLIENT_TIMING } from '@jee/shared';
import { jobs, tests, type Pool } from '@jee/db';
import type { Logger } from 'pino';
import { runAutoSubmit, sweepExpiredAttempts } from './jobs/autoSubmit.js';
import { runMcqScoring } from './jobs/mcqScore.js';
import { runComputeFlags } from './jobs/computeFlags.js';

/**
 * Claims and runs one-shot jobs from `job_runs`.
 *
 * No timers, no in-memory schedule. The worker can be killed at any instant —
 * including during a deploy ten minutes after the test ends, which is exactly
 * when auto-submit runs — and a restarted process simply finds the job still
 * due and runs it. A lease means a crash mid-job releases the row rather than
 * stranding it.
 */

export interface SchedulerDeps {
  pool: Pool;
  log: Logger;
  isRunning: () => boolean;
  pollIntervalMs: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** How often the deadline sweep runs, regardless of how fast the loop polls. */
const SWEEP_INTERVAL_MS = 60_000;

/**
 * Makes sure the jobs that must happen are on the queue, against the window the
 * test currently has. Idempotent: calling it on every poll never duplicates a
 * run, and never moves a job that is already claimed (see `scheduleJob`).
 *
 * The job queued here is the END-OF-WINDOW close, not the per-student
 * finalising — that is `sweepExpiredAttempts`, which runs inline on every poll
 * because it must happen continuously rather than once. This one still fires
 * at `ends_at + autoSubmitDelayMs`, which is safe for a rolling window because
 * every student's deadline is clipped at `ends_at`: the last possible clock
 * runs out then, and never after.
 *
 * It is scheduled the moment a test is known, not at the end of the
 * test, so that it exists on the queue well before it is needed. That is also
 * why this re-reads the test every poll rather than only at boot: a paper that
 * is rescheduled between now and the event must drag its safety net with it,
 * and a worker that had already queued the job would otherwise keep the old
 * date forever.
 *
 * The other post-test jobs are admin-triggered: scoring 10,000 attempts is a
 * decision a person should make after reading the reconciliation report.
 */
export async function ensureScheduled(pool: Pool, log: Logger): Promise<void> {
  const test = await tests.getCurrentTest(pool);
  if (!test) return;

  const autoSubmitAt = new Date(test.ends_at.getTime() + SERVER_TIMING.autoSubmitDelayMs);
  // Returns a row when it queued the job or moved it, and nothing when the
  // queue already agreed with the test — so this logs on change, not on poll.
  const scheduled = await jobs.scheduleJob('auto_submit', test.id, autoSubmitAt, pool);
  if (scheduled) {
    log.info(
      { testId: test.id, runAfter: autoSubmitAt.toISOString(), status: scheduled.status },
      'auto-submit scheduled for the test window',
    );
  }
}

/**
 * Runs the per-student auto-submit sweep, at most once a minute.
 *
 * The poll loop ticks every 5 seconds because that is the right latency for
 * claiming a due job, but a student's deadline does not need 5-second
 * resolution — being finalised up to a minute after their time runs out costs
 * them nothing, because the routes have already stopped accepting their
 * answers at the deadline itself. This keeps the sweep off 11 of every 12
 * polls across a window that may be three days long.
 *
 * In-process state, deliberately: it is an optimisation, not correctness. A
 * worker that restarts simply sweeps on its first poll, and a sweep that runs
 * more often than intended is a no-op UPDATE.
 */
let lastSweepAt = 0;

async function sweepIfDue(pool: Pool, log: Logger): Promise<void> {
  if (Date.now() - lastSweepAt < SWEEP_INTERVAL_MS) return;
  lastSweepAt = Date.now();

  const test = await tests.getCurrentTest(pool);
  if (!test || test.status !== 'live') return;
  await sweepExpiredAttempts(test.id, pool, log);
}

export async function runScheduler(deps: SchedulerDeps): Promise<void> {
  const { pool, log } = deps;

  while (deps.isRunning()) {
    try {
      await ensureScheduled(pool, log);
      await sweepIfDue(pool, log);
      const run = await jobs.claimNextJobRun(SERVER_TIMING.jobLockMs, pool);

      if (!run) {
        await sleep(deps.pollIntervalMs);
        continue;
      }

      log.info({ job: run.job, testId: run.test_id, attempt: run.attempts_made }, 'job claimed');
      const started = Date.now();

      try {
        const result = await dispatch(run.job, run.test_id, pool, log);
        await jobs.completeJobRun(run.id, result, pool);
        log.info(
          { job: run.job, testId: run.test_id, durationMs: Date.now() - started },
          'job complete',
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await jobs.failJobRun(run.id, message, SERVER_TIMING.jobMaxAttempts, pool);
        log.error({ job: run.job, testId: run.test_id, err: message }, 'job failed');
      }
    } catch (error) {
      // A failure to even reach the queue must not kill the loop: the database
      // may be mid-failover and the next poll will succeed.
      log.error(
        { err: error instanceof Error ? error.message : String(error) },
        'scheduler poll failed',
      );
      await sleep(deps.pollIntervalMs);
    }
  }
}

async function dispatch(
  job: jobs.JobName,
  testId: number | null,
  pool: Pool,
  log: Logger,
): Promise<Record<string, unknown>> {
  if (testId === null) throw new Error(`job ${job} has no test_id`);

  switch (job) {
    case 'auto_submit':
      return runAutoSubmit(testId, pool, log);
    case 'mcq_score':
      return runMcqScoring(testId, pool, log);
    case 'compute_flags':
      return runComputeFlags(testId, pool, log);
    default: {
      const exhaustive: never = job;
      throw new Error(`unknown job ${String(exhaustive)}`);
    }
  }
}

export const timings = { ...SERVER_TIMING, ...CLIENT_TIMING };
