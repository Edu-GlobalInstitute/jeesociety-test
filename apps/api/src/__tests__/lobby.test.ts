import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTest,
  createTestApi,
  markPaid,
  request,
  signUp,
  type Student,
  type TestApi,
} from './helpers.js';

/**
 * Registration, the key release, and submit — against a ROLLING window.
 *
 * The key tests are the ones that matter most in this file: the decryption key
 * must not be obtainable outside the window, by anyone, through any route — a
 * leaked key invalidates the entire event.
 *
 * The rest of the file turns on one distinction. `tests.starts_at` and
 * `tests.ends_at` bound the period in which a student may BEGIN, and are days
 * apart. `attempts.deadline_at` is one student's own three hours, stamped when
 * they first ask for the key. Nothing a student does is timed against the
 * window except the act of starting.
 */

let api: TestApi;
let student: Student;
let testId: number;
let paperKey: string;

beforeAll(async () => {
  api = await createTestApi('apilobby');
  ({ testId, paperKey } = await createTest(api));
});
afterAll(async () => {
  await api.close();
});
beforeEach(async () => {
  student = await signUp(api);
  await markPaid(api, student, testId);
});

/**
 * Puts the test's window where a case needs it, in minutes relative to now.
 *
 * Negative `opensInMinutes` means the window is already open, which is the
 * ordinary state for a rolling test and the starting point for most cases
 * here. `durationMinutes` is what one student gets, and is deliberately
 * independent of the window's width.
 */
async function setWindow(
  opensInMinutes: number,
  closesInMinutes: number,
  durationMinutes = 180,
): Promise<void> {
  await api.db.pool.query(
    `UPDATE tests
        SET starts_at = now() + make_interval(mins => $2),
            ends_at = now() + make_interval(mins => $3),
            lobby_opens_at = now() + make_interval(mins => $2),
            duration_minutes = $4
      WHERE id = $1`,
    [testId, opensInMinutes, closesInMinutes, durationMinutes],
  );
}

/** The common case: a window that opened an hour ago and runs for three days. */
const openWindow = (durationMinutes = 180) => setWindow(-60, 3 * 24 * 60, durationMinutes);

const register = (cookie = student.cookie) =>
  request(api.app).post('/attempt/register').set('Cookie', cookie).send({});

const getKey = (cookie = student.cookie) =>
  request(api.app).get('/attempt/key').set('Cookie', cookie);

const deadlineOf = async (attemptId: string): Promise<Date | null> => {
  const { rows } = await api.db.pool.query<{ deadline_at: Date | null }>(
    `SELECT deadline_at FROM attempts WHERE id = $1`,
    [attemptId],
  );
  return rows[0]?.deadline_at ?? null;
};

describe('POST /attempt/register', () => {
  it('admits a paid student at any point inside the window', async () => {
    await openWindow();
    const response = await register();
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('registered');
    expect(response.body.attemptId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('is idempotent across a double-click', async () => {
    await openWindow();
    const [a, b] = await Promise.all([register(), register()]);
    expect(a.body.attemptId).toBe(b.body.attemptId);
  });

  /**
   * The point of the rolling window. Under the synchronised model this student
   * — turning up two days into a three-day window — had lost the paper.
   */
  it('admits a student who arrives days after the window opened', async () => {
    await setWindow(-2 * 24 * 60, 24 * 60);
    const response = await register();
    expect(response.status).toBe(200);
  });

  it('refuses before the window opens', async () => {
    await setWindow(90, 3 * 24 * 60);
    const response = await register();
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('window_not_open');
  });

  it('refuses once the window has closed', async () => {
    await setWindow(-5 * 60, -1);
    const response = await register();
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('window_closed');
  });

  it('refuses a student who has not paid', async () => {
    await openWindow();
    const unpaid = await signUp(api);
    const response = await register(unpaid.cookie);
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('not_paid');
  });

  /**
   * One sitting per student. The unique index on (user_id, test_id) stops a
   * second attempt ROW; this stops a finished student being handed back onto
   * their own completed attempt and sent to a paper they may not reopen.
   */
  it('refuses a student who has already submitted', async () => {
    await openWindow();
    const registered = await register();
    await getKey();
    await request(api.app)
      .post('/attempt/submit')
      .set('Cookie', student.cookie)
      .send({ attemptId: registered.body.attemptId, revision: 1, answers: { q1: 'A' } });

    const again = await register();
    expect(again.status).toBe(403);
    expect(again.body.error).toBe('already_submitted');
  });
});

describe('GET /attempt/key', () => {
  it('refuses before the window opens, however close', async () => {
    // Registered while the window was open, then the window is moved ahead of
    // them: the key must still be refused, because the gate is the clock and
    // not the attempt row.
    await openWindow();
    await register();
    await api.db.pool.query(
      `UPDATE tests SET lobby_opens_at = now() + interval '1 second',
                        starts_at = now() + interval '1 second'
        WHERE id = $1`,
      [testId],
    );

    const response = await getKey();
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('not_started');
    // Nothing resembling the key may appear in a refusal either.
    expect(JSON.stringify(response.body)).not.toContain(paperKey);
  });

  it('refuses after the window has closed, and leaks nothing', async () => {
    await openWindow();
    await register();
    await setWindow(-5 * 60, -1);

    const response = await getKey();
    expect(response.status).toBe(403);
    expect(JSON.stringify(response.body)).not.toContain(paperKey);
  });

  it('releases the key to a registered student inside the window', async () => {
    await openWindow();
    await register();

    const response = await getKey();
    expect(response.status).toBe(200);
    expect(response.body.key).toBe(paperKey);
    expect(response.body.endsAt).toBeGreaterThan(response.body.serverTime);
  });

  /**
   * The clock starts here, not at registration, and it is the student's own.
   */
  it('stamps a deadline of their duration from now, not the window end', async () => {
    await setWindow(-60, 3 * 24 * 60, 180);
    const registered = await register();
    const response = await getKey();

    const expected = Date.now() + 180 * 60_000;
    expect(response.body.endsAt).toBeGreaterThan(expected - 60_000);
    expect(response.body.endsAt).toBeLessThan(expected + 60_000);

    // Emphatically not the window, which is three days out.
    const { rows } = await api.db.pool.query<{ ends_at: Date }>(
      `SELECT ends_at FROM tests WHERE id = $1`,
      [testId],
    );
    expect(response.body.endsAt).toBeLessThan(rows[0]!.ends_at.getTime() - 60 * 60_000);
    expect(await deadlineOf(registered.body.attemptId)).toBeInstanceOf(Date);
  });

  /**
   * The clip, which is what makes a window closable at a scheduled time: a
   * student starting 40 minutes before the close gets 40 minutes, not 180.
   */
  it('clips the deadline at the window close for a late starter', async () => {
    await setWindow(-60, 40, 180);
    await register();
    const response = await getKey();

    const expected = Date.now() + 40 * 60_000;
    expect(response.body.endsAt).toBeGreaterThan(expected - 60_000);
    expect(response.body.endsAt).toBeLessThan(expected + 60_000);
  });

  /**
   * The anti-abuse property of the whole design. Without it a student opens
   * the paper, reads it, closes the tab, and comes back with a fresh clock.
   */
  it('returns the same deadline on a second request, so the clock cannot be restarted', async () => {
    await openWindow();
    const registered = await register();
    const first = await getKey();

    await api.db.pool.query(
      `UPDATE attempts SET key_issued_at = now() - interval '90 minutes',
                           deadline_at = deadline_at - interval '90 minutes'
        WHERE id = $1`,
      [registered.body.attemptId],
    );
    const before = await deadlineOf(registered.body.attemptId);

    const second = await getKey();
    expect(second.status).toBe(200);
    expect(await deadlineOf(registered.body.attemptId)).toEqual(before);
    expect(second.body.endsAt).toBeLessThan(first.body.endsAt);
  });

  it('refuses a student who never registered', async () => {
    await openWindow();
    const latecomer = await signUp(api);
    await markPaid(api, latecomer, testId);

    const response = await getKey(latecomer.cookie);
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('not_registered');
    expect(JSON.stringify(response.body)).not.toContain(paperKey);
  });

  it('refuses a student who has already submitted', async () => {
    await openWindow();
    const registered = await register();
    await getKey();
    await request(api.app)
      .post('/attempt/submit')
      .set('Cookie', student.cookie)
      .send({ attemptId: registered.body.attemptId, revision: 1, answers: { q1: 'A' } });

    const response = await getKey();
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('already_submitted');
    expect(JSON.stringify(response.body)).not.toContain(paperKey);
  });

  it('refuses without a session', async () => {
    await openWindow();
    const response = await request(api.app).get('/attempt/key');
    expect(response.status).toBe(401);
    expect(JSON.stringify(response.body)).not.toContain(paperKey);
  });

  it('marks the attempt in_progress so the reconciliation report is accurate', async () => {
    await openWindow();
    const registered = await register();
    await getKey();

    const { rows } = await api.db.pool.query<{ status: string; key_issued_at: Date }>(
      `SELECT status, key_issued_at FROM attempts WHERE id = $1`,
      [registered.body.attemptId],
    );
    expect(rows[0]!.status).toBe('in_progress');
    expect(rows[0]!.key_issued_at).toBeInstanceOf(Date);
  });
});

describe('POST /attempt/sync', () => {
  /**
   * The instructions page runs a real sync as a device check, before the
   * student has started anything. Refusing it would fail that check for every
   * student and send them into the paper without the warning it exists to give.
   */
  it('accepts a sync from a registered student who has not started', async () => {
    await openWindow();
    const registered = await register();
    const response = await request(api.app)
      .post('/attempt/sync')
      .set('Cookie', student.cookie)
      .send({ attemptId: registered.body.attemptId, revision: 1, answers: {} });
    expect(response.status).toBe(200);
  });

  it('refuses once the student’s own clock has run out, though the window is open', async () => {
    await openWindow();
    const registered = await register();
    await getKey();
    // Their three hours are gone; the window still has days left.
    // key_issued_at moves with it: the CHECK on `attempts` refuses a deadline
    // that precedes the moment the paper was opened, which is the invariant
    // that stops a deadline being edited to something impossible.
    await api.db.pool.query(
      `UPDATE attempts SET key_issued_at = now() - interval '181 minutes',
                           deadline_at = now() - interval '1 minute'
        WHERE id = $1`,
      [registered.body.attemptId],
    );

    const response = await request(api.app)
      .post('/attempt/sync')
      .set('Cookie', student.cookie)
      .send({ attemptId: registered.body.attemptId, revision: 2, answers: { q1: 'A' } });
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('window_closed');
  });
});

describe('POST /attempt/submit', () => {
  async function startedAttempt(): Promise<string> {
    await openWindow();
    const response = await register();
    await getKey();
    return response.body.attemptId as string;
  }

  it('returns a receipt and finalises the attempt', async () => {
    const attemptId = await startedAttempt();
    const response = await request(api.app)
      .post('/attempt/submit')
      .set('Cookie', student.cookie)
      .send({ attemptId, revision: 4, answers: { q1: 'A' } });

    expect(response.status).toBe(200);
    expect(response.body.receipt).toMatch(new RegExp(`^JEE-${testId}-\\d{8}-\\d{6}$`));
    expect(response.body.alreadySubmitted).toBe(false);
  });

  it('returns 200 and the same receipt on a double-click', async () => {
    const attemptId = await startedAttempt();
    const send = () =>
      request(api.app)
        .post('/attempt/submit')
        .set('Cookie', student.cookie)
        .send({ attemptId, revision: 4, answers: { q1: 'A' } });

    const first = await send();
    const second = await send();
    expect(second.status).toBe(200);
    expect(second.body.receipt).toBe(first.body.receipt);
    expect(second.body.alreadySubmitted).toBe(true);
  });

  it('still accepts a jittered submit a little after their deadline', async () => {
    const attemptId = await startedAttempt();
    await api.db.pool.query(
      `UPDATE attempts SET key_issued_at = now() - interval '180 minutes',
                           deadline_at = now() - interval '30 seconds'
        WHERE id = $1`,
      [attemptId],
    );

    const response = await request(api.app)
      .post('/attempt/submit')
      .set('Cookie', student.cookie)
      .send({ attemptId, revision: 4, answers: { q1: 'A' } });
    expect(response.status).toBe(200);
  });

  it('refuses long after their deadline, pointing at auto-submit', async () => {
    const attemptId = await startedAttempt();
    await api.db.pool.query(
      `UPDATE attempts SET key_issued_at = now() - interval '210 minutes',
                           deadline_at = now() - interval '30 minutes'
        WHERE id = $1`,
      [attemptId],
    );

    const response = await request(api.app)
      .post('/attempt/submit')
      .set('Cookie', student.cookie)
      .send({ attemptId, revision: 4, answers: { q1: 'A' } });
    expect(response.status).toBe(403);
    expect(response.body.message).toMatch(/finalised automatically/i);
  });

  it('computes no score', async () => {
    const attemptId = await startedAttempt();
    await request(api.app)
      .post('/attempt/submit')
      .set('Cookie', student.cookie)
      .send({ attemptId, revision: 4, answers: { q1: 'A' } });

    const { rows } = await api.db.pool.query(
      `SELECT mcq_score, total_score FROM attempts WHERE id = $1`,
      [attemptId],
    );
    expect(rows[0]!.mcq_score).toBeNull();
    expect(rows[0]!.total_score).toBeNull();
  });
});

describe('GET /attempt/state', () => {
  it('hands back last synced state so a replacement machine can resume', async () => {
    await openWindow();
    const registered = await register();
    await getKey();
    await request(api.app)
      .post('/attempt/sync')
      .set('Cookie', student.cookie)
      .send({ attemptId: registered.body.attemptId, revision: 7, answers: { q1: 'A' } });

    const response = await request(api.app).get('/attempt/state').set('Cookie', student.cookie);
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ revision: 7, answers: { q1: 'A' } });
    expect(JSON.stringify(response.body)).not.toContain(paperKey);
  });

  it('resumes against the student’s own deadline, not the window', async () => {
    await setWindow(-60, 3 * 24 * 60, 180);
    await register();
    const key = await getKey();

    const response = await request(api.app).get('/attempt/state').set('Cookie', student.cookie);
    expect(response.body.endsAt).toBe(key.body.endsAt);
  });
});

/**
 * The lock. While a test is on sale and the inside is not finished, its row
 * sits at `scheduled` and none of the three routes that open the paper may
 * work — a client-side coming-soon screen would be cosmetic on its own.
 */
describe('the lock on tests.status', () => {
  const lock = () =>
    api.db.pool.query(`UPDATE tests SET status = 'scheduled' WHERE id = $1`, [testId]);
  const unlock = () =>
    api.db.pool.query(`UPDATE tests SET status = 'live' WHERE id = $1`, [testId]);

  afterEach(unlock);

  it('refuses registration while the test is locked', async () => {
    await openWindow();
    await lock();
    const response = await register();
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('not_open');
  });

  it('refuses the paper key while the test is locked, and leaks nothing', async () => {
    await openWindow();
    await register();
    await lock();

    const response = await getKey();
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('not_open');
    expect(JSON.stringify(response.body)).not.toContain(paperKey);
  });

  it('refuses a sync while the test is locked', async () => {
    await openWindow();
    const registered = await register();
    await getKey();
    await lock();

    const response = await request(api.app)
      .post('/attempt/sync')
      .set('Cookie', student.cookie)
      .send({ attemptId: registered.body.attemptId, revision: 2, answers: { q1: 'A' } });
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('not_open');
  });

  it('still lets a closed test submit and resume, so a receipt survives the event', async () => {
    // auto_submit moves the row to `closed` after the window shuts. A student
    // fetching their receipt after that must not be told the test is shut.
    await openWindow();
    const registered = await register();
    await getKey();
    await api.db.pool.query(`UPDATE tests SET status = 'closed' WHERE id = $1`, [testId]);

    const submitted = await request(api.app)
      .post('/attempt/submit')
      .set('Cookie', student.cookie)
      .send({ attemptId: registered.body.attemptId, revision: 3, answers: { q1: 'A' } });
    expect(submitted.status).toBe(200);

    const state = await request(api.app).get('/attempt/state').set('Cookie', student.cookie);
    expect(state.status).toBe(200);
  });

  it('tells the status endpoint, so the client shows coming soon not a 403', async () => {
    await openWindow();
    await lock();
    const locked = await request(api.app).get('/test/status').set('Cookie', student.cookie);
    expect(locked.status).toBe(200);
    expect(locked.body.examOpen).toBe(false);
    // Paid is independent of the lock: the student has paid, they just cannot
    // get in yet, and the register page reads both to choose its copy.
    expect(locked.body.paid).toBe(true);

    await unlock();
    const open = await request(api.app).get('/test/status').set('Cookie', student.cookie);
    expect(open.body.examOpen).toBe(true);
  });
});
