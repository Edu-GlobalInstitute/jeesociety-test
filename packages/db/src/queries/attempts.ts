import type { AnswerMap, AttemptFlag, AttemptStatus, LengthMap } from '@jee/shared';
import { one, rows, type Queryable } from '../query.js';

/**
 * The attempt row and the four statements that move it. Three of these run
 * during the event and are the reason the system is safe:
 *
 *   syncAttempt    - guarded by `revision <`, so out-of-order delivery is a no-op
 *   submitAttempt  - guarded by `submitted_at IS NULL`, so it is idempotent
 *   autoSubmitAll  - finalises everything the two above missed (in jobs.ts)
 */

export interface AttemptRow {
  id: string;
  user_id: string;
  test_id: number;
  answers: AnswerMap;
  revision: number;
  status: AttemptStatus;
  registered_at: Date | null;
  key_issued_at: Date | null;
  /**
   * When this student's clock runs out: `key_issued_at` plus the test's
   * duration, clipped at the window's `ends_at`. Stamped once, when the key is
   * first issued, and never moved again -- see 013_rolling_window.sql.
   *
   * Null until they open the paper. Every timing decision for a student reads
   * this and not `tests.ends_at`, because in a rolling window no two students
   * share a deadline.
   */
  deadline_at: Date | null;
  last_sync_at: Date | null;
  submitted_at: Date | null;
  receipt: string | null;
  mcq_score: number | null;
  total_score: number | null;
  needs_review: boolean;
  flags: AttemptFlag[];
  last_ip: string | null;
}

const ATTEMPT_COLUMNS = `
  id, user_id, test_id, answers, revision, status,
  registered_at, key_issued_at, deadline_at, last_sync_at, submitted_at, receipt,
  mcq_score, total_score, needs_review, flags, last_ip
`;

/** The same list, qualified, for the one statement that joins `tests`. */
const ATTEMPT_COLUMNS_QUALIFIED = ATTEMPT_COLUMNS.split(',')
  .map((column) => `a.${column.trim()}`)
  .join(', ');

export function getAttempt(attemptId: string, db?: Queryable): Promise<AttemptRow | null> {
  return one<AttemptRow>(
    `SELECT ${ATTEMPT_COLUMNS} FROM attempts WHERE id = $1`,
    [attemptId],
    db,
  );
}

export function getAttemptForUser(
  userId: string,
  testId: number,
  db?: Queryable,
): Promise<AttemptRow | null> {
  return one<AttemptRow>(
    `SELECT ${ATTEMPT_COLUMNS} FROM attempts WHERE user_id = $1 AND test_id = $2`,
    [userId, testId],
    db,
  );
}

/**
 * Registration is what admits a student. In the rolling window it is no longer
 * a separate ceremony in a lobby: the route calls this and then issues the key
 * in the same visit, at whatever hour the student turns up. The cutoff that
 * used to sit on it — `starts_at` — is gone, and the only bound left is the
 * window's `ends_at`, checked in the route.
 *
 * Registering still does NOT start the clock. That happens in `markKeyIssued`,
 * when the paper is actually handed over.
 *
 * ON CONFLICT makes a double-click, a refresh or two open tabs return the same
 * row rather than an error.
 */
export function registerAttempt(
  userId: string,
  testId: number,
  db?: Queryable,
): Promise<AttemptRow | null> {
  return one<AttemptRow>(
    `INSERT INTO attempts (user_id, test_id, status)
          VALUES ($1, $2, 'registered')
     ON CONFLICT (user_id, test_id) DO UPDATE SET user_id = EXCLUDED.user_id
       RETURNING ${ATTEMPT_COLUMNS}`,
    [userId, testId],
    db,
  );
}

/**
 * Records that the paper key was handed over, and starts this student's clock.
 *
 * Both halves are COALESCE'd onto their existing values, which is the whole
 * anti-abuse story for a rolling window: a student who opens the paper, reads
 * it, closes the tab and comes back an hour later re-enters a test with one
 * hour less on it. Re-requesting the key cannot rewind the deadline, because
 * the second call writes nothing.
 *
 * The deadline is computed in SQL, from `now()` and the test row, so it cannot
 * be set by anything the client sends, and the LEAST() clip against ends_at is
 * applied in the same statement that issues the key. There is no window in
 * which an attempt exists with an unclipped deadline.
 */
export function markKeyIssued(attemptId: string, db?: Queryable): Promise<AttemptRow | null> {
  return one<AttemptRow>(
    `UPDATE attempts a
        SET key_issued_at = COALESCE(a.key_issued_at, now()),
            deadline_at = COALESCE(
              a.deadline_at,
              LEAST(
                now() + make_interval(mins => t.duration_minutes),
                t.ends_at
              )
            ),
            status = CASE WHEN a.status = 'registered' THEN 'in_progress' ELSE a.status END
       FROM tests t
      WHERE a.id = $1
        AND t.id = a.test_id
      RETURNING ${ATTEMPT_COLUMNS_QUALIFIED}`,
    [attemptId],
    db,
  );
}

export interface SyncResult {
  /** True when this request advanced server state. */
  updated: boolean;
  /** The revision the server now holds — not necessarily the one just sent. */
  revision: number;
}

/**
 * The hot path. Runs ~1.2M times per event.
 *
 * `revision < $revision` is the whole concurrency story: a sync that arrives out
 * of order, or from a second tab that is behind, matches nothing and changes
 * nothing. That is not an error — it is the normal consequence of a flaky
 * network — so the caller returns 200 with the server's current revision and the
 * client carries on at its own pace.
 *
 * `submitted_at IS NULL` means a late sync can never reopen a finalised attempt.
 */
export async function syncAttempt(
  params: {
    attemptId: string;
    userId: string;
    revision: number;
    answers: AnswerMap;
    ip: string | null;
  },
  db?: Queryable,
): Promise<SyncResult> {
  const row = await one<{ updated_revision: number | null; current_revision: number }>(
    `WITH guarded AS (
       UPDATE attempts
          SET answers      = $3,
              revision     = $4,
              last_sync_at = now(),
              last_ip      = $5,
              status       = CASE WHEN status = 'registered' THEN 'in_progress'
                                  ELSE status END
        WHERE id = $1
          AND user_id = $2
          AND revision < $4
          AND submitted_at IS NULL
        RETURNING revision
     )
     SELECT (SELECT revision FROM guarded) AS updated_revision,
            a.revision                     AS current_revision
       FROM attempts a
      WHERE a.id = $1 AND a.user_id = $2`,
    [
      params.attemptId,
      params.userId,
      JSON.stringify(params.answers),
      params.revision,
      params.ip,
    ],
    db,
  );

  if (!row) return { updated: false, revision: 0 };
  return {
    updated: row.updated_revision !== null,
    revision: row.updated_revision ?? row.current_revision,
  };
}

/**
 * Lengths only — never the text. Recorded even for a stale revision, because a
 * late-arriving revision still describes real state at that point and makes the
 * growth curve more complete. ON CONFLICT DO NOTHING keeps the first writer.
 */
export async function recordSnapshot(
  attemptId: string,
  revision: number,
  lengths: LengthMap,
  ip: string | null,
  db?: Queryable,
): Promise<void> {
  await rows(
    `INSERT INTO sync_snapshots (attempt_id, revision, lengths, ip)
          VALUES ($1, $2, $3, $4)
     ON CONFLICT (attempt_id, revision) DO NOTHING`,
    [attemptId, revision, JSON.stringify(lengths), ip],
    db,
  );
}

export interface SnapshotRow {
  revision: number;
  lengths: LengthMap;
  ip: string | null;
  at: Date;
}

export function listSnapshots(attemptId: string, db?: Queryable): Promise<SnapshotRow[]> {
  return rows<SnapshotRow>(
    `SELECT revision, lengths, ip, at
       FROM sync_snapshots
      WHERE attempt_id = $1
      ORDER BY revision ASC`,
    [attemptId],
    db,
  );
}

export interface SubmitResult {
  /** The receipt now on the row — the new one, or the one already there. */
  receipt: string;
  submittedAt: Date;
  /** True when this call found the attempt already submitted and changed nothing. */
  alreadySubmitted: boolean;
}

/**
 * Idempotent finalise. Writes one row and returns; it computes no score and
 * calls no model.
 *
 * `submitted_at IS NULL` is what makes a double-click, a client retry and a
 * racing auto-submit all safe: the first one wins and every later one reads back
 * the same receipt. `revision <= $revision` accepts a submit carrying the state
 * the server already has, which is the common case when the last sync landed.
 */
export async function submitAttempt(
  params: {
    attemptId: string;
    userId: string;
    revision: number;
    answers: AnswerMap;
    receipt: string;
  },
  db?: Queryable,
): Promise<SubmitResult | null> {
  const updated = await one<{ receipt: string; submitted_at: Date }>(
    `UPDATE attempts
        SET answers      = $3,
            revision     = GREATEST(revision, $4),
            submitted_at = now(),
            status       = 'submitted',
            receipt      = $5
      WHERE id = $1
        AND user_id = $2
        AND submitted_at IS NULL
        AND revision <= $4
      RETURNING receipt, submitted_at`,
    [
      params.attemptId,
      params.userId,
      JSON.stringify(params.answers),
      params.revision,
      params.receipt,
    ],
    db,
  );

  if (updated) {
    return {
      receipt: updated.receipt,
      submittedAt: updated.submitted_at,
      alreadySubmitted: false,
    };
  }

  // Zero rows. Either it was already submitted — the usual case, and a 200 with
  // the existing receipt — or the client is behind the server's revision, which
  // must still finalise rather than leave the attempt open.
  const existing = await one<{ receipt: string | null; submitted_at: Date | null }>(
    `SELECT receipt, submitted_at FROM attempts WHERE id = $1 AND user_id = $2`,
    [params.attemptId, params.userId],
    db,
  );
  if (!existing) return null;

  if (existing.submitted_at && existing.receipt) {
    return {
      receipt: existing.receipt,
      submittedAt: existing.submitted_at,
      alreadySubmitted: true,
    };
  }

  // Not submitted, but the submit carried a revision older than the server's.
  // The server's state is the newer of the two, so finalise what it already
  // holds rather than overwriting it with the client's stale copy.
  const finalised = await one<{ receipt: string; submitted_at: Date }>(
    `UPDATE attempts
        SET submitted_at = now(), status = 'submitted', receipt = $3
      WHERE id = $1 AND user_id = $2 AND submitted_at IS NULL
      RETURNING receipt, submitted_at`,
    [params.attemptId, params.userId, params.receipt],
    db,
  );
  if (!finalised) return null;
  return {
    receipt: finalised.receipt,
    submittedAt: finalised.submitted_at,
    alreadySubmitted: false,
  };
}

/** Appends flags and raises needs_review. Never touches any score column. */
export async function addFlags(
  attemptId: string,
  flags: AttemptFlag[],
  db?: Queryable,
): Promise<void> {
  if (flags.length === 0) return;
  await rows(
    `UPDATE attempts
        SET flags = $2::jsonb,
            needs_review = true
      WHERE id = $1`,
    [attemptId, JSON.stringify(flags)],
    db,
  );
}
