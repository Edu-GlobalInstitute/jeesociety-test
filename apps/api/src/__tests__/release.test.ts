import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTest,
  createTestApi,
  markPaid,
  request,
  signUp,
  signUpAdmin,
  startAttempt,
  type Student,
  type TestApi,
} from './helpers.js';

/**
 * Releasing results.
 *
 * The release is the one action in the portal that cannot be taken back by
 * pressing it again — a cohort that has seen its marks has seen them. What this
 * file holds is the set of things that must be true before it will fire, and in
 * particular the one that was missing: a paper that was started and never
 * finalised is invisible to every count the release screen reads, because they
 * all filter on `submitted_at IS NOT NULL`. Releasing with those outstanding
 * publishes a cohort that is quietly missing people, and tells them there is no
 * submitted paper for their account while their answers sit in
 * `attempts.answers`.
 */

let api: TestApi;
let admin: Student;
let testId: number;

/** Finalises an attempt and gives it a score, the way submit + scoring would. */
async function finaliseAndScore(attemptId: string, score: number): Promise<void> {
  await api.db.pool.query(
    `UPDATE attempts
        SET submitted_at = now(), status = 'submitted', receipt = 'JEE-TEST-' || substr(id::text, 1, 6),
            mcq_score = $2, total_score = $2
      WHERE id = $1`,
    [attemptId, score],
  );
}

async function addStudent(): Promise<string> {
  const student = await signUp(api);
  await markPaid(api, student, testId);
  return startAttempt(api, student, testId);
}

const statusOf = () =>
  request(api.app).get(`/admin/results/${testId}/status`).set('Cookie', admin.cookie);

const release = () =>
  request(api.app)
    .post(`/admin/results/${testId}/release`)
    .set('Cookie', admin.cookie)
    .send({ reason: 'results launched' });

beforeAll(async () => {
  api = await createTestApi('apirelease');
  ({ testId } = await createTest(api));
  admin = await signUpAdmin(api);

  // The window is over: `live` is a blocker in its own right and would mask the
  // ones under test.
  await api.db.pool.query(`UPDATE tests SET status = 'closed' WHERE id = $1`, [testId]);
});
afterAll(async () => {
  await api.close();
});

describe('an unfinalised paper blocks the release', () => {
  let unfinalised = '';

  it('is counted, where every other figure on the screen misses it', async () => {
    await finaliseAndScore(await addStudent(), 212);
    unfinalised = await addStudent(); // started, never submitted

    const response = await statusOf();
    expect(response.status).toBe(200);

    // The point of the finding: nothing else sees this attempt.
    expect(response.body.unscored).toBe(0);
    expect(response.body.stats.submitted).toBe(1);
    expect(response.body.stats.scored).toBe(1);
    expect(response.body.stats.inProgress).toBe(1);
  });

  it('is named in the blockers, in words the screen can show', async () => {
    const response = await statusOf();
    expect(response.body.blockers).toEqual(
      expect.arrayContaining([expect.stringContaining('not been finalised')]),
    );
  });

  it('refuses the release itself, not only the screen', async () => {
    const response = await release();
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('not_ready');

    const { rows } = await api.db.pool.query<{ results_released_at: Date | null }>(
      `SELECT results_released_at FROM tests WHERE id = $1`,
      [testId],
    );
    expect(rows[0]!.results_released_at).toBeNull();
  });

  it('releases once that paper is finalised and scored', async () => {
    await finaliseAndScore(unfinalised, 96);

    const ready = await statusOf();
    expect(ready.body.stats.inProgress).toBe(0);
    expect(ready.body.blockers).toEqual([]);

    const response = await release();
    expect(response.status).toBe(200);
    expect(response.body.ranked).toBe(2);

    const { rows } = await api.db.pool.query<{ results_released_at: Date | null }>(
      `SELECT results_released_at FROM tests WHERE id = $1`,
      [testId],
    );
    expect(rows[0]!.results_released_at).not.toBeNull();
  });
});

describe('the student-facing gate', () => {
  /**
   * Behavioural, where security-invariants.test.ts only greps results.ts for the
   * string `results_released_at`. A refactor that keeps the string and drops the
   * check passes that test and fails this one.
   */
  it('sends no mark until the release has happened', async () => {
    const fresh = await createTestApi('apigate');
    try {
      const { testId: otherTest } = await createTest(fresh);
      await fresh.db.pool.query(`UPDATE tests SET status = 'closed' WHERE id = $1`, [otherTest]);

      const student = await signUp(fresh);
      await markPaid(fresh, student, otherTest);
      const attempt = await fresh.db.pool.query<{ id: string }>(
        `INSERT INTO attempts (user_id, test_id, status, key_issued_at, submitted_at,
                               receipt, mcq_score, total_score)
              VALUES ($1, $2, 'submitted', now(), now(), 'JEE-GATE-1', 188, 188)
           RETURNING id`,
        [student.userId, otherTest],
      );
      expect(attempt.rows[0]!.id).toBeTruthy();

      const before = await request(fresh.app)
        .get(`/results/${otherTest}`)
        .set('Cookie', student.cookie);
      expect(before.status).toBe(200);
      expect(before.body.released).toBe(false);
      expect(before.body.receipt).toBe('JEE-GATE-1');
      // The mark exists in the row above and must not be anywhere in the body.
      expect(before.body.score).toBeUndefined();
      expect(before.body.review).toBeUndefined();
      expect(JSON.stringify(before.body)).not.toContain('188');

      await fresh.db.pool.query(
        `UPDATE tests SET results_released_at = now() WHERE id = $1`,
        [otherTest],
      );

      const after = await request(fresh.app)
        .get(`/results/${otherTest}`)
        .set('Cookie', student.cookie);
      expect(after.body.released).toBe(true);
      expect(after.body.score).toBe(188);
    } finally {
      await fresh.close();
    }
  });
});
