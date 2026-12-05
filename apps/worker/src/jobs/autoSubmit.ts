import { SERVER_TIMING } from '@jee/shared';
import { jobs, tests, type Pool } from '@jee/db';
import type { Logger } from 'pino';

/**
 * The sweep the whole design rests on.
 *
 * Every student's clock runs out at their own `deadline_at`, so finalising is
 * continuous rather than a single pass at the end of the event. This runs from
 * the scheduler loop and finalises whoever has just timed out, from their last
 * synced answers. That is what makes the submit button a convenience: a student
 * whose machine died at minute 178, or whose submit failed five times, is
 * graded on what the server already holds.
 *
 * Deliberately NOT a `job_runs` row. That table is one-shot work with a lease
 * and a UNIQUE (job, test_id), which is exactly wrong for something that must
 * happen a few thousand times across a three-day window: the row would go
 * `done` after the first run and never fire again. This is instead one
 * idempotent UPDATE called from the poll loop. Two workers racing it is
 * harmless — the second matches nothing — so it needs no lock at all.
 *
 * Returns the number finalised so the caller can decide whether it is worth a
 * log line. Silence is the normal case and the loop must not narrate it.
 */
export async function sweepExpiredAttempts(
  testId: number,
  pool: Pool,
  log: Logger,
): Promise<number> {
  const { autoSubmitted } = await jobs.autoSubmitAll(testId, SERVER_TIMING.submitGraceMs, pool);
  if (autoSubmitted > 0) {
    log.info({ testId, autoSubmitted }, 'auto-submitted attempts whose time ran out');
  }
  return autoSubmitted;
}

/**
 * The end of the event: the one-shot job that runs once the whole window has
 * closed, after the last possible deadline plus grace.
 *
 * Two jobs in one, and both need the window to be over:
 *
 *   * A final sweep. The rolling sweep above has almost certainly already
 *     caught everyone, but this one cannot be skipped: if the worker was down
 *     for the last ten minutes of the window, this is the pass that finalises
 *     whoever was still writing.
 *   * Closing the test row, which is what stops `/attempt/*` for good and lets
 *     scoring begin.
 *
 * The reconciliation report is emitted here rather than per sweep, because its
 * value is in the totals for the whole event.
 */
export async function runAutoSubmit(
  testId: number,
  pool: Pool,
  log: Logger,
): Promise<Record<string, unknown>> {
  const started = Date.now();
  const { autoSubmitted } = await jobs.autoSubmitAll(testId, SERVER_TIMING.submitGraceMs, pool);
  const report = await jobs.reconciliationReport(testId, pool);

  // Emitted every time, because the shape of this report is how you find out
  // that sync was failing for part of the cohort. A high auto-submit count or
  // a high staleAtClose count both mean something went wrong during the test.
  log.info({ durationMs: Date.now() - started, ...report }, 'auto-submit reconciliation');

  if (report.started > 0) {
    const autoShare = report.autoSubmitted / report.started;
    if (autoShare > 0.1) {
      log.warn(
        { autoShare: Number(autoShare.toFixed(3)), ...report },
        'unusually high auto-submit share — sync was probably failing for part of the cohort',
      );
    }
  }

  await tests.setTestStatus(testId, 'closed', pool);
  return { ...report, autoSubmitted };
}
