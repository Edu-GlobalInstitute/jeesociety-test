import { closePool, getPool, jobs, results, tests } from '@jee/db';

/**
 * Ends the demo test now, runs the real worker jobs (auto-submit, then MCQ
 * scoring), computes ranks and releases results — the whole post-test sequence
 * an admin would drive from the results screen, compressed for a walkthrough.
 *
 *   npx tsx _finish-demo.ts <testId>
 */
const testId = Number(process.argv[2] ?? '6');
const pool = getPool();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const admin = await pool.query<{ id: string }>(
  `SELECT id FROM "user" WHERE email = 'jeesocietydev@gmail.com'`,
);
const adminId = admin.rows[0]?.id;
if (!adminId) throw new Error('no admin user to attribute the release to');

// 1. Close the window.
await pool.query(
  `UPDATE tests
      SET starts_at      = least(starts_at, now() - interval '2 minutes'),
          lobby_opens_at = least(lobby_opens_at, now() - interval '32 minutes'),
          ends_at        = now() - interval '1 second'
    WHERE id = $1 AND ends_at > now()`,
  [testId],
);
console.log('1/4  test window ended');

// 2. Auto-submit sweep — finalises anything still open and closes the test.
await jobs.requeueJob('auto_submit', testId, pool);
for (let i = 0; i < 60; i += 1) {
  const test = await tests.getTest(testId, pool);
  if (test?.status === 'closed' || test?.status === 'graded') break;
  await sleep(1000);
}
console.log('2/4  auto-submit done, test closed');

// 3. Scoring — 75 comparisons per attempt against tests.answer_key.
await jobs.requeueJob('mcq_score', testId, pool);
let unscored = await results.countUnscored(testId, pool);
for (let i = 0; i < 90 && unscored > 0; i += 1) {
  await sleep(1000);
  unscored = await results.countUnscored(testId, pool);
}
if (unscored > 0) throw new Error(`${unscored} attempts still unscored — is the worker running?`);
console.log('3/4  scoring complete');

// 4. Ranks, then release.
const ranking = await results.computeRanks(testId, pool);
const released = await results.releaseResults({ testId, adminId }, pool);
console.log(`4/4  ranked ${ranking.ranked} attempts; results ${released ? 'released' : 'were already released'}`);

const mine = await pool.query(
  `SELECT total_score, rank, percentile, subject_scores
     FROM attempts WHERE test_id = $1 AND user_id = 'demo_student'`,
  [testId],
);
if (mine.rows[0]) console.log('\ndemo student:', JSON.stringify(mine.rows[0]));
console.log(`\nScorecard: http://localhost:3001/scorecard?testId=${testId}`);

await closePool();
