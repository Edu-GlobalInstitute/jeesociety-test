import { Router, type Request } from 'express';
import {
  CLIENT_TIMING,
  SERVER_TIMING,
  SubmitSchema,
  SyncSchema,
  answerLengths,
  generateReceipt,
  hasExamOpened,
  isExamOpen,
  type AnswerMap,
  type TestStatus,
} from '@jee/shared';
import { attempts, payments, pick, tests, type Pool } from '@jee/db';
import type { Auth } from '../auth.js';
import { currentUser, requireUser } from '../middleware/session.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { badRequest, forbidden, notFound } from '../middleware/errors.js';
import type { Logger } from '../logger.js';

/**
 * The student-facing routes. Four of them, in the order a student meets them:
 * register (admission), key (their start instant), sync (every 90 s), submit
 * (once).
 *
 * The window is ROLLING: it is open for days, and a student sits the paper
 * whenever they choose inside it. There is no lobby and no shared start. The
 * consequence that shapes every route below is that `tests.ends_at` is NOT a
 * student's deadline — it is only the outer bound of the window. Each student
 * has their own `attempts.deadline_at`, stamped when they open the paper, and
 * that is what sync and submit are checked against. Reading ends_at here
 * instead would hand a student who started at 11pm on the last day a clock
 * that expired three days ago.
 *
 * Every one whitelists its response. There is no res.json(row) in this file —
 * a `tests` row carries `paper_key` and `answer_key`, and one careless
 * serialisation of it would invalidate the entire event.
 *
 * All four are behind `tests.status`. While the test is on sale but the inside
 * is not finished the row sits at `scheduled`, and these routes answer 403
 * `not_open` — the coming-soon screen in the exam app is the polite face of
 * this check, not the check itself. Promoting the row to `live` opens them.
 */

export interface AttemptRouteDeps {
  pool: Pool;
  auth: Auth;
  log: Logger;
}

/** The client's real address, honest only because trust proxy is a hop count. */
function clientIp(req: Request): string | null {
  return req.ip ?? null;
}

/**
 * The lock, in one place so all four routes read identically.
 *
 * `allowPast` is for the two routes a student may legitimately reach after the
 * event — submit inside its grace window, and state for a receipt or a resume.
 * Those accept `closed` and `graded` as well, because auto-submit moves the row
 * to `closed` and a student asking for their receipt afterwards must not be
 * told the test is shut. The three routes that open the paper accept `live`
 * only.
 */
function requireExamOpen(
  test: { status: TestStatus; starts_at: Date },
  options: { allowPast?: boolean } = {},
): void {
  const open = options.allowPast ? hasExamOpened(test.status) : isExamOpen(test.status);
  if (open) return;
  throw forbidden(
    'not_open',
    'The test is not open yet. You are registered — we will email you before it opens.',
  );
}

export function attemptRoutes({ pool, auth, log }: AttemptRouteDeps): Router {
  const router = Router();
  const user = requireUser(auth);

  // 2 per minute per user. A client syncs once per 90 s, so this is ~3x its
  // normal rate and still catches a loop. See middleware/rateLimit.ts.
  const syncLimiter = createRateLimiter({
    windowMs: 60_000,
    max: 2,
    message: 'Syncing too often. Your answers are saved locally and will sync shortly.',
  });

  /* ---------------------------------------------------------------------- */
  /* POST /attempt/register — the lobby. This is what admits a student.      */
  /* ---------------------------------------------------------------------- */
  router.post('/register', user, async (req, res) => {
    const me = currentUser(req);
    const test = await tests.getCurrentTest(pool);
    if (!test) throw notFound('no_test', 'There is no scheduled test.');
    requireExamOpen(test);

    const now = Date.now();
    if (now < test.starts_at.getTime()) {
      throw forbidden(
        'window_not_open',
        `This test opens at ${test.starts_at.toISOString()}.`,
      );
    }
    // The only cutoff left. It used to be `starts_at`, which cost a student the
    // whole paper for arriving thirty minutes late; now a student is refused
    // only once the window itself is over.
    if (now >= test.ends_at.getTime()) {
      throw forbidden('window_closed', 'This test has closed.');
    }
    // One sitting per student, enforced here and by UNIQUE (user_id, test_id).
    // The unique row alone is not enough: without this check a student who has
    // already submitted would re-register onto their OWN finished attempt and
    // be sent to a paper they may not reopen. They are told plainly instead.
    const existing = await attempts.getAttemptForUser(me.id, test.id, pool);
    if (existing?.submitted_at) {
      throw forbidden(
        'already_submitted',
        'You have already sat this test. Each student may attempt it once.',
      );
    }
    // Mock tests are free and open to any signed-in student; the scholarship
    // test is the paid one. The flag is read rather than `kind` so that a free
    // re-run of a scholarship paper needs no exception here — see the column
    // comment in 006_admin_portal.sql.
    if (test.requires_payment && !(await payments.hasPaid(me.id, test.id, pool))) {
      throw forbidden('not_paid', 'Complete payment to enter the test.');
    }

    const attempt = await attempts.registerAttempt(me.id, test.id, pool);
    if (!attempt) throw notFound('attempt_failed', 'Could not create the attempt.');

    log.info({ attemptId: attempt.id, testId: test.id }, 'attempt registered');
    res.json({
      attemptId: attempt.id,
      status: attempt.status,
      revision: attempt.revision,
      registeredAt: attempt.registered_at?.toISOString() ?? new Date().toISOString(),
    });
  });

  /* ---------------------------------------------------------------------- */
  /* GET /attempt/key — the paper key, and the student's clock starts here.   */
  /* ---------------------------------------------------------------------- */
  router.get('/key', user, async (req, res) => {
    const me = currentUser(req);
    const test = await tests.getCurrentTest(pool);
    if (!test) throw notFound('no_test', 'There is no scheduled test.');
    requireExamOpen(test);

    const now = Date.now();
    if (now < test.starts_at.getTime()) {
      // Time is checked against the database clock, not the client's. A client
      // whose clock runs fast asks early and is told to wait.
      throw forbidden('not_started', 'This test has not opened yet.');
    }
    if (now >= test.ends_at.getTime()) {
      throw forbidden('test_over', 'The test window has closed.');
    }

    const attempt = await attempts.getAttemptForUser(me.id, test.id, pool);
    if (!attempt) {
      throw forbidden('not_registered', 'You did not register for this test in the lobby.');
    }
    if (attempt.submitted_at) {
      throw forbidden('already_submitted', 'This attempt has already been submitted.');
    }

    // Read through the one function allowed to touch key material. The guard on
    // starts_at is repeated inside it, in SQL, so a bug in the check above
    // cannot release the key early.
    const key = await tests.readPaperKeyForRelease(test.id, pool);
    if (!key) throw notFound('no_key', 'The paper is not ready. Contact an invigilator.');

    // This is the instant the student's clock starts, and the returned row
    // carries the deadline it was stamped with. A second call returns the SAME
    // deadline — COALESCE in the statement — so reopening the paper after a
    // crash resumes the original clock rather than restarting it.
    const started = await attempts.markKeyIssued(attempt.id, pool);
    if (!started?.deadline_at) {
      throw notFound('no_attempt', 'Could not start the attempt.');
    }
    log.info(
      { attemptId: attempt.id, deadlineAt: started.deadline_at.toISOString() },
      'paper key released',
    );

    res.json({
      key,
      attemptId: attempt.id,
      // This student's deadline, never the window's end. For someone starting
      // near the close these differ by minutes, and the exam app renders the
      // timer straight from it.
      endsAt: started.deadline_at.getTime(),
      serverTime: Date.now(),
    });
  });

  /* ---------------------------------------------------------------------- */
  /* POST /attempt/sync — the hot path. ~1.2M requests per event.            */
  /* ---------------------------------------------------------------------- */
  router.post('/sync', user, syncLimiter, async (req, res) => {
    const me = currentUser(req);
    const body = SyncSchema.parse(req.body);

    const test = await tests.getCurrentTest(pool);
    if (!test) throw notFound('no_test', 'There is no scheduled test.');
    requireExamOpen(test);

    /*
     * Checked against this student's own clock. `syncAttempt` below is already
     * scoped to the user, so reading the deadline from their attempt costs the
     * hot path one indexed lookup and removes any need to trust the client's
     * idea of what time it is.
     *
     * An attempt with no deadline has not opened the paper yet, and that is a
     * legitimate caller rather than an error: the instructions page sends a
     * real sync round trip as one of its device checks, precisely so that a
     * student finds out their network is broken BEFORE their clock starts.
     * Refusing it there would have failed that check for every student. Such a
     * sync is bounded by the window instead, which is the only clock that
     * applies to someone who has not begun.
     */
    const attempt = await attempts.getAttemptForUser(me.id, test.id, pool);
    const deadline = attempt?.deadline_at?.getTime() ?? test.ends_at.getTime();
    if (Date.now() > deadline) {
      throw forbidden('window_closed', 'Your time has run out.');
    }

    const answers: AnswerMap = body.answers;
    const ip = clientIp(req);

    const result = await attempts.syncAttempt(
      {
        attemptId: body.attemptId,
        userId: me.id,
        revision: body.revision,
        answers,
        ip,
      },
      pool,
    );

    // Lengths only. Recorded whether or not the update applied, because a
    // late-arriving revision still describes real state at that point.
    await attempts.recordSnapshot(
      body.attemptId,
      body.revision,
      answerLengths(answers),
      ip,
      pool,
    );

    // A stale revision is 200, not an error. It means an out-of-order request
    // arrived, which is normal on these networks, and a 4xx would make every
    // client treat it as failure and retry-storm.
    res.json({
      ok: true,
      revision: result.revision,
      stale: !result.updated,
      serverTime: Date.now(),
    });
  });

  /* ---------------------------------------------------------------------- */
  /* POST /attempt/submit — idempotent finalise. One row, and no score.     */
  /* ---------------------------------------------------------------------- */
  router.post('/submit', user, async (req, res) => {
    const me = currentUser(req);
    const body = SubmitSchema.parse(req.body);

    const test = await tests.getCurrentTest(pool);
    if (!test) throw notFound('no_test', 'There is no scheduled test.');
    requireExamOpen(test, { allowPast: true });

    // The client spreads its submission across 45 s of jitter and then retries
    // with backoff, so the window here is deliberately wider than the student's
    // own deadline — and it is their deadline, not the test's, for the same
    // reason as sync. The grace matches the auto-submit sweep's, so an attempt
    // is never finalised by the sweep while its own submit is still in flight.
    const own = await attempts.getAttemptForUser(me.id, test.id, pool);
    const deadline = own?.deadline_at?.getTime() ?? test.ends_at.getTime();
    if (Date.now() > deadline + SERVER_TIMING.submitGraceMs) {
      throw forbidden(
        'window_closed',
        'The submission window has closed. Your answers were finalised automatically.',
      );
    }

    const result = await attempts.submitAttempt(
      {
        attemptId: body.attemptId,
        userId: me.id,
        revision: body.revision,
        answers: body.answers,
        receipt: generateReceipt(test.id),
      },
      pool,
    );

    if (!result) throw notFound('no_attempt', 'No such attempt.');

    log.info(
      { attemptId: body.attemptId, alreadySubmitted: result.alreadySubmitted },
      'attempt submitted',
    );

    // Already submitted is a 200 with the existing receipt. The student may
    // have double-clicked, or the client may have retried a request that
    // actually succeeded.
    res.json({
      ok: true,
      receipt: result.receipt,
      submittedAt: result.submittedAt.toISOString(),
      alreadySubmitted: result.alreadySubmitted,
    });
  });

  /* ---------------------------------------------------------------------- */
  /* GET /attempt/state — resume support after a crash on a new machine.     */
  /* ---------------------------------------------------------------------- */
  router.get('/state', user, async (req, res) => {
    const me = currentUser(req);
    const test = await tests.getCurrentTest(pool);
    if (!test) throw notFound('no_test', 'There is no scheduled test.');
    requireExamOpen(test, { allowPast: true });

    const attempt = await attempts.getAttemptForUser(me.id, test.id, pool);
    if (!attempt) throw notFound('no_attempt', 'No attempt for this test.');

    // A student on a replacement machine has no IndexedDB. This hands back the
    // last synced state so they resume where the server last heard from them.
    res.json({
      ...pick(attempt, ['id', 'revision', 'status', 'answers']),
      submittedAt: attempt.submitted_at?.toISOString() ?? null,
      receipt: attempt.receipt,
      serverTime: Date.now(),
      // Their clock, which is what a resumed client must count down to. Falls
      // back to the window for an attempt that has not opened the paper yet
      // and so has no deadline stamped.
      endsAt: (attempt.deadline_at ?? test.ends_at).getTime(),
    });
  });

  return router;
}

export const attemptTimings = CLIENT_TIMING;
export { badRequest };
