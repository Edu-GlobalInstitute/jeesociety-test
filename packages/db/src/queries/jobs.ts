import { SERVER_TIMING } from '@jee/shared';
import { one, rows, type Queryable } from '../query.js';

/**
 * One-shot job bookkeeping. Every scheduled or admin-triggered job is a row in
 * job_runs rather than a timer in process memory, which is what lets the worker
 * be killed and restarted at any point: on boot it reads the table and carries
 * on. `locked_until` leases a claim so a crashed worker's job comes back;
 * UNIQUE (job, test_id) means a double trigger cannot produce two runs.
 */

export type JobName = 'auto_submit' | 'mcq_score' | 'compute_flags';

export interface JobRunRow {
  id: number;
  job: JobName;
  test_id: number | null;
  status: 'pending' | 'running' | 'done' | 'failed';
  run_after: Date;
  attempts_made: number;
  result: Record<string, unknown> | null;
  error: string | null;
}

const JOB_COLUMNS = `id, job, test_id, status, run_after, attempts_made, result, error`;

/**
 * Schedules a job, and moves it if the window it was scheduled against moved.
 *
 * Safe to call repeatedly — `ensureScheduled` calls it on every poll.
 *
 * The update half is not a nicety. This used to be `DO NOTHING`, which meant a
 * job outlived the test it was scheduled for: auto-submit is queued as soon as
 * a test exists, so rescheduling the paper left the row pointing at the old
 * `ends_at`, and nothing moved it. The job then fired on the original date,
 * found no attempt `in_progress`, completed, and marked itself `done` — after
 * which `DO NOTHING` meant it was never queued again. The event would have run
 * with no auto-submit at all, and the only sign of it would have been students
 * who closed their laptop without pressing submit staying `in_progress`
 * forever.
 *
 * Guarded on `status = 'pending'`, so a job that is running, done or failed is
 * never dragged to a new time underneath whatever is holding it — moving a
 * claimed job is how auto-submit would fire twice. `IS DISTINCT FROM` keeps the
 * statement a no-op, and the caller's log quiet, when nothing actually changed.
 *
 * It cannot repair a job that has already fired against the old window. If a
 * test is moved after its original auto-submit has run, that row is `done` and
 * stays `done`; the pre-test checklist is what catches it.
 */
export function scheduleJob(
  job: JobName,
  testId: number,
  runAfter: Date,
  db?: Queryable,
): Promise<JobRunRow | null> {
  return one<JobRunRow>(
    `INSERT INTO job_runs (job, test_id, run_after)
          VALUES ($1, $2, $3)
     ON CONFLICT (job, test_id) DO UPDATE
        SET run_after = EXCLUDED.run_after
      WHERE job_runs.status = 'pending'
        AND job_runs.run_after IS DISTINCT FROM EXCLUDED.run_after
       RETURNING ${JOB_COLUMNS}`,
    [job, testId, runAfter],
    db,
  );
}

/** Admin re-trigger: puts a done or failed job back on the queue. */
export function requeueJob(
  job: JobName,
  testId: number,
  db?: Queryable,
): Promise<JobRunRow | null> {
  return one<JobRunRow>(
    `INSERT INTO job_runs (job, test_id, run_after, status)
          VALUES ($1, $2, now(), 'pending')
     ON CONFLICT (job, test_id) DO UPDATE
        SET status = 'pending', run_after = now(), locked_until = NULL,
            error = NULL, completed_at = NULL
       RETURNING ${JOB_COLUMNS}`,
    [job, testId],
    db,
  );
}

/**
 * Claims the next due job. SKIP LOCKED so concurrent workers never collide, and
 * a lease so a crashed worker's job returns to the queue rather than stranding.
 */
export function claimNextJobRun(
  leaseMs: number = SERVER_TIMING.jobLockMs,
  db?: Queryable,
): Promise<JobRunRow | null> {
  return one<JobRunRow>(
    `UPDATE job_runs
        SET status = 'running',
            locked_until = now() + make_interval(secs => $1::float8),
            attempts_made = attempts_made + 1,
            started_at = COALESCE(started_at, now())
      WHERE id = (
        SELECT id FROM job_runs
         WHERE run_after <= now()
           AND (status = 'pending'
                OR (status = 'running' AND locked_until < now()))
         ORDER BY run_after ASC, id ASC
         LIMIT 1
         FOR UPDATE SKIP LOCKED)
      RETURNING ${JOB_COLUMNS}`,
    [leaseMs / 1000],
    db,
  );
}

export async function completeJobRun(
  id: number,
  result: Record<string, unknown>,
  db?: Queryable,
): Promise<void> {
  await rows(
    `UPDATE job_runs
        SET status = 'done', result = $2, completed_at = now(), error = NULL
      WHERE id = $1`,
    [id, JSON.stringify(result)],
    db,
  );
}

export async function failJobRun(
  id: number,
  error: string,
  maxAttempts: number = SERVER_TIMING.jobMaxAttempts,
  db?: Queryable,
): Promise<void> {
  await rows(
    `UPDATE job_runs
        SET status = CASE WHEN attempts_made >= $3 THEN 'failed' ELSE 'pending' END,
            error = $2,
            locked_until = NULL,
            run_after = now() + interval '30 seconds',
            completed_at = CASE WHEN attempts_made >= $3 THEN now() ELSE NULL END
      WHERE id = $1`,
    [id, error.slice(0, 2000), maxAttempts],
    db,
  );
}

export function listJobRuns(testId: number, db?: Queryable): Promise<JobRunRow[]> {
  return rows<JobRunRow>(
    `SELECT ${JOB_COLUMNS} FROM job_runs WHERE test_id = $1 ORDER BY id`,
    [testId],
    db,
  );
}

/* -------------------------------------------------------------------------- */
/* Auto-submit — the real safety net                                           */
/* -------------------------------------------------------------------------- */

export interface AutoSubmitResult {
  autoSubmitted: number;
}

/**
 * Finalises every attempt whose own clock has run out, from its last synced
 * answers.
 *
 * This is what makes the submit button a convenience rather than a requirement:
 * a student whose machine died at minute 178 is graded on whatever the server
 * last received, which is at most 90 seconds behind what they typed.
 *
 * In the rolling window this is a SWEEP, not a single end-of-event pass. It
 * runs every minute for the whole length of the window and finalises the
 * handful of students who have just timed out, rather than the whole cohort at
 * once. That changes three things from the synchronised model:
 *
 *   * The bound is `deadline_at`, each student's own, not the test's ends_at.
 *   * It must be cheap when it matches nothing, which is most of the time.
 *     `attempts_deadline_sweep_idx` is partial on exactly this predicate.
 *   * It is no longer the last thing that happens to the test, so it does NOT
 *     close the test row. The scheduler does that, once, after ends_at.
 *
 * `grace` is the same submit grace the routes honour, so the sweep never
 * finalises an attempt whose own submission is still legitimately in flight --
 * the client jitters across 45 s and then retries with backoff.
 *
 * Still one statement, so there is no partial sweep to resume, and re-running
 * it is a no-op because `submitted_at IS NULL` no longer matches.
 *
 * `status = 'in_progress'` deliberately excludes attempts that registered and
 * never opened the paper: those have no key, no answers, no deadline and no
 * business carrying a receipt. They are counted separately in the report.
 */
export async function autoSubmitAll(
  testId: number,
  graceMs: number,
  db?: Queryable,
): Promise<AutoSubmitResult> {
  const finalised = await rows<{ id: string }>(
    `UPDATE attempts
        SET status = 'auto_submitted',
            submitted_at = now(),
            receipt = 'JEE-' || test_id || '-AUTO-' || substr(id::text, 1, 6)
      WHERE test_id = $1
        AND submitted_at IS NULL
        AND status = 'in_progress'
        AND deadline_at IS NOT NULL
        AND now() > deadline_at + make_interval(secs => $2::double precision / 1000)
      RETURNING id`,
    [testId, graceMs],
    db,
  );
  return { autoSubmitted: finalised.length };
}

export interface ReconciliationReport {
  testId: number;
  registered: number;
  started: number;
  manuallySubmitted: number;
  autoSubmitted: number;
  neverStarted: number;
  zeroAnswer: number;
  /** Attempts whose last sync was more than 5 minutes before the window closed. */
  staleAtClose: number;
}

/**
 * Emitted after every auto-submit run. An unusually high auto-submit count means
 * sync was failing for part of the cohort, and that is something to find out
 * from a report rather than from a parent's phone call six days later.
 */
export async function reconciliationReport(
  testId: number,
  db?: Queryable,
): Promise<ReconciliationReport> {
  const row = await one<Record<string, number>>(
    `SELECT
       count(*)                                                   AS registered,
       count(*) FILTER (WHERE key_issued_at IS NOT NULL)           AS started,
       count(*) FILTER (WHERE status = 'submitted')                AS manually_submitted,
       count(*) FILTER (WHERE status = 'auto_submitted')           AS auto_submitted,
       count(*) FILTER (WHERE key_issued_at IS NULL)               AS never_started,
       count(*) FILTER (WHERE key_issued_at IS NOT NULL
                          AND answers = '{}'::jsonb)               AS zero_answer,
       -- Stale against the student's OWN deadline, not a shared close time:
       -- in a rolling window those differ by days, and comparing every
       -- attempt to tests.ends_at would report the entire cohort as stale.
       -- An attempt still running is not stale yet, so it is excluded.
       count(*) FILTER (WHERE key_issued_at IS NOT NULL
                          AND deadline_at IS NOT NULL
                          AND now() > deadline_at
                          AND (last_sync_at IS NULL
                               OR last_sync_at < deadline_at - interval '5 minutes')) AS stale_at_close
     FROM attempts WHERE test_id = $1`,
    [testId],
    db,
  );

  return {
    testId,
    registered: Number(row?.registered ?? 0),
    started: Number(row?.started ?? 0),
    manuallySubmitted: Number(row?.manually_submitted ?? 0),
    autoSubmitted: Number(row?.auto_submitted ?? 0),
    neverStarted: Number(row?.never_started ?? 0),
    zeroAnswer: Number(row?.zero_answer ?? 0),
    staleAtClose: Number(row?.stale_at_close ?? 0),
  };
}
