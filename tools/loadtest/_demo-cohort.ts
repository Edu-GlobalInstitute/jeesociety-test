import { hashPassword } from 'better-auth/crypto';
import { closePool, getPool } from '@jee/db';

/** A synthetic cohort so the demo student's rank and percentile mean something. */
const testId = Number(process.argv[2] ?? '6');
const count = Number(process.argv[3] ?? '120');
const pool = getPool();

function generateReceipt(id: number): string {
  const d = new Date();
  const part = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  return `JEE-${id}-${part}-${String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')}`;
}

const keyRow = await pool.query<{ answer_key: Record<string, string> }>(
  'SELECT answer_key FROM tests WHERE id = $1',
  [testId],
);
const answerKey = keyRow.rows[0]?.answer_key;
if (!answerKey) throw new Error('no answer key');
const refs = Object.keys(answerKey);

const qRows = await pool.query<{ question_ref: string; kind: string; options: { key: string }[] }>(
  'SELECT question_ref, kind, options FROM questions WHERE test_id = $1',
  [testId],
);
const byRef = new Map(qRows.rows.map((r) => [r.question_ref, r]));

// One password hash for the whole synthetic cohort: the hasher is deliberately slow.
const hash = await hashPassword('CohortPass123!');

// Ability spread roughly like a real mock: a few very strong, a long middle, some weak.
function ability(i: number): number {
  const u = (i + 0.5) / count;
  return Math.min(0.95, Math.max(0.08, 0.18 + 0.72 * Math.pow(u, 1.6)));
}

const firstNames = ['Aarav','Diya','Ishaan','Ananya','Vihaan','Saanvi','Arjun','Myra','Reyansh','Aadhya','Kabir','Anika','Vivaan','Pari','Aryan','Navya','Rudra','Kiara','Dhruv','Ira'];
const lastNames = ['Sharma','Verma','Patel','Reddy','Nair','Iyer','Gupta','Singh','Das','Rao','Joshi','Mehta'];

let created = 0;
for (let i = 0; i < count; i += 1) {
  const id = `demo_c${i}`;
  const name = `${firstNames[i % firstNames.length]} ${lastNames[(i * 7) % lastNames.length]}`;
  const email = `cohort-${i}@demo.test`;
  const p = ability(i);
  // How much of the paper they even get to — weaker students leave more blank.
  const attemptRate = Math.min(1, 0.55 + p * 0.5);

  const answers: Record<string, string> = {};
  for (const ref of refs) {
    if (Math.random() > attemptRate) continue;
    const q = byRef.get(ref);
    const correct = answerKey[ref];
    if (Math.random() < p) {
      answers[ref] = correct;
    } else if (q?.kind === 'scq') {
      const wrong = (q.options ?? []).map((o) => o.key).filter((k) => k !== correct);
      answers[ref] = wrong[Math.floor(Math.random() * wrong.length)] ?? correct;
    } else {
      const n = Number(correct);
      const delta = [1, -1, 2, -2, 10][Math.floor(Math.random() * 5)];
      answers[ref] = String(Math.max(0, n + delta));
    }
  }

  await pool.query(
    `INSERT INTO "user" ("id","name","email","emailVerified") VALUES ($1,$2,$3,true)
     ON CONFLICT ("email") DO NOTHING`,
    [id, name, email],
  );
  await pool.query(
    `INSERT INTO "account" ("id","accountId","providerId","userId","password")
     VALUES ($1,$2,'credential',$3,$4) ON CONFLICT ("id") DO NOTHING`,
    [`acc_${id}`, id, id, hash],
  );
  await pool.query(
    `INSERT INTO payments (user_id, test_id, razorpay_order_id, razorpay_payment_id, amount, status)
     VALUES ($1,$2,$3,$4,50000,'paid') ON CONFLICT (razorpay_payment_id) DO NOTHING`,
    [id, testId, `order_${id}_${testId}`, `pay_${id}_${testId}`],
  );
  await pool.query(
    `INSERT INTO attempts (user_id, test_id, answers, revision, status, registered_at,
                           key_issued_at, last_sync_at, submitted_at, receipt)
     VALUES ($1,$2,$3::jsonb,$4,'submitted', now() - interval '70 minutes',
             now() - interval '60 minutes', now() - interval '5 minutes',
             now() - interval '5 minutes', $5)
     ON CONFLICT (user_id, test_id) DO NOTHING`,
    [id, testId, JSON.stringify(answers), 20 + Math.floor(Math.random() * 30), generateReceipt(testId)],
  );
  created += 1;
  if (created % 40 === 0) console.log(`  ${created}/${count}`);
}

console.log(`cohort of ${created} synthetic students submitted for test ${testId}`);
await closePool();
