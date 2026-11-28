'use client';

import type { Report } from '@jee/shared';

/**
 * The first and last pages of the downloadable report.
 *
 * Both are `display: none` on screen and only appear when the report is
 * printed. A cover sheet is meaningless on a web page the student is already
 * looking at, and the mentorship page belongs at the end of a document someone
 * keeps — not wedged between the scorecard and the solutions.
 */

/** One subject's line on the cover's score block. */
export interface CoverSubject {
  label: string;
  correct: number;
  wrong: number;
  unattempted: number;
  marks: number;
}

export interface CoverDetails {
  studentName: string | null;
  testName: string;
  receipt: string | null;
  submittedAt: string | null;
  score: number | null;
  maxMarks: number;
  /**
   * The subject split, printed beside the total.
   *
   * It sits on the cover because the scorecard it comes from is screen
   * furniture that the printed report hides, and because the summary sheet
   * that used to carry it has been dropped. A report whose only subject
   * figures were buried three sheets in would be the thing a parent asked
   * about first.
   */
  subjects: CoverSubject[];
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ReportCover(d: CoverDetails) {
  return (
    <section className="rp__page rp__cover" aria-hidden="true">
      <div className="rp__coverTop">
        <span className="rp__coverBrand">JEESOCIETY</span>
        <span className="rp__coverKicker">Penultimate JEE Test</span>
      </div>

      <div className="rp__coverMain">
        <h1 className="rp__coverTitle">
          JEE Penultimate Test
          <span className="rp__coverTitleSub">Performance &amp; Improvement Report</span>
        </h1>

        <p className="rp__coverFor">
          Prepared for <strong>{d.studentName ?? 'Candidate'}</strong>
        </p>

        <dl className="rp__coverFacts">
          <div>
            <dt>Test</dt>
            <dd>{d.testName}</dd>
          </div>
          <div>
            <dt>Submitted</dt>
            <dd>{formatDate(d.submittedAt)}</dd>
          </div>
          <div>
            <dt>Receipt</dt>
            <dd className="tnum">{d.receipt ?? '—'}</dd>
          </div>
        </dl>

        <div className="rp__coverScore">
          <div className="rp__coverScoreMain">
            <span className="rp__coverScoreValue tnum">
              {d.score ?? '—'}
              <span className="rp__coverScoreMax">/ {d.maxMarks}</span>
            </span>
            <span className="rp__coverScoreLabel">Total marks</span>
          </div>

          {d.subjects.length > 0 ? (
            <table className="rp__coverSplit">
              <thead>
                <tr>
                  <th />
                  <th>Correct</th>
                  <th>Wrong</th>
                  <th>Skipped</th>
                  <th>Marks</th>
                </tr>
              </thead>
              <tbody>
                {d.subjects.map((s) => (
                  <tr key={s.label}>
                    <th scope="row">{s.label}</th>
                    <td className="tnum">{s.correct}</td>
                    <td className="tnum">{s.wrong}</td>
                    <td className="tnum">{s.unattempted}</td>
                    <td className="tnum">
                      <strong>{s.marks}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}
        </div>

        <ol className="rp__coverContents">
          <li>Question-by-question analysis, per subject</li>
          <li>The core chapters you can still win marks in, chapter by chapter</li>
          <li>The study order to take them in</li>
          <li>What to do next</li>
        </ol>

        {/* The solutions are deliberately not in this document — say where they
            are, or a student will assume they were forgotten. */}
        <p className="rp__coverWhere">
          The full paper with worked solutions for all 75 questions is on your
          scorecard page at <strong>jeesociety.in</strong>, where you can filter to just the
          questions you got wrong.
        </p>
      </div>

      <p className="rp__coverFoot">
        Marking: +4 for a correct answer, −1 for a wrong one, 0 for unattempted · jeesociety.in
      </p>
    </section>
  );
}

/* ========================================================================== */

/**
 * The closing page.
 *
 * Deliberately the last sheet and nowhere else: a student reading their own
 * marks should reach the analysis before they reach an offer. The claims here
 * are about what the programme provides, with no promise about results.
 *
 * Laid out as the printed mentorship spread: the WhatsApp thread on the left
 * against the four things the programme actually hands over, then alone-versus
 * -mentored side by side. The chat is a drawn mock-up, not a screenshot, so it
 * stays sharp at print resolution and carries no real person's messages.
 */

/** The small glyph tiles on the four feature cards. */
function CardIcon({ name }: { name: 'chat' | 'play' | 'list' | 'person' }) {
  const common = {
    width: 14,
    height: 14,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (name === 'chat')
    return (
      <svg {...common}>
        <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.9 9.9 0 0 1-4-.8L3 21l1.9-4.6A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z" />
      </svg>
    );
  if (name === 'play')
    return (
      <svg {...common}>
        <rect x="2" y="4" width="20" height="16" rx="3" />
        <path d="m10 9 5 3-5 3Z" fill="currentColor" />
      </svg>
    );
  if (name === 'list')
    return (
      <svg {...common}>
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
      </svg>
    );
  return (
    <svg {...common}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

/** The green tick beside each promise in the hero column. */
function Tick() {
  return (
    <svg
      className="rp__tick"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="12" fill="#22a05a" />
      <path
        d="m7 12.3 3.4 3.4L17 9"
        fill="none"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const FEATURES: { icon: 'chat' | 'play' | 'list' | 'person'; title: string; body: string }[] = [
  {
    icon: 'chat',
    title: 'Unlimited doubt support',
    body: 'Ask as many doubts as you need, from any chapter. Send a photo on WhatsApp and solve it with your mentor — no limits.',
  },
  {
    icon: 'play',
    title: 'The best lectures, zero fluff',
    body: 'Crisp, exam-first lectures for every core chapter. Watch once, understand properly, move on.',
  },
  {
    icon: 'list',
    title: '30 hand-picked questions per chapter',
    body: 'The patterns that keep coming back. Finish all 30 and the chapter is done.',
  },
  {
    icon: 'person',
    title: 'Special meets with Shreyash Bhaiya',
    body: 'Live sessions on strategy, mindset and exam temperament — the kind you clear your evening for.',
  },
];

export function MentorshipPage({ report }: { report: Report }) {
  const { recoverable, recoverableFromCore, scored, maxMarks } = report;

  /* The chapter the chat names is this student's own biggest core gap, so the
     mock-up is about their paper rather than a stock example. Falls back to a
     named chapter when nothing was missed — never to a blank. */
  const worstCore = report.subjects
    .flatMap((s) => s.coreChapters)
    .filter((c) => c.asked > 0 && c.missed > 0)
    .sort((a, b) => b.recoverable - a.recoverable)[0];
  const chatChapter = worstCore?.chapter ?? 'Coordination Compounds';

  return (
    <section className="rp__page rp__mentor" aria-hidden="true">
      <div className="rp__mentorTop">
        <span className="rp__mentorMark">JEESOCIETY</span>
        <span className="rp__mentorKicker">JEESociety Mentorship</span>
      </div>

      <h2 className="rp__mentorTitle">
        You know what to do.
        <br />
        Now <em>actually do it</em> — every day.
      </h2>

      <p className="rp__mentorLede">
        You have the 21 core chapters, the study order, and{' '}
        {recoverableFromCore > 0 ? (
          <>
            a report that says exactly where your next{' '}
            <strong>{recoverableFromCore} marks</strong> are — out of the {recoverable} between{' '}
            {scored} and {maxMarks}
          </>
        ) : recoverable > 0 ? (
          <>
            a report that prices every one of the {recoverable} marks between {scored} and{' '}
            {maxMarks}
          </>
        ) : (
          <>a clear picture of the hours it takes</>
        )}
        . The plan was never the hard part.{' '}
        <strong>Showing up daily, without a shred of self-doubt, is.</strong> If a plan alone were
        enough, every aspirant would be sitting at 98+ percentile.
      </p>

      <p className="rp__mentorQuote">
        They aren’t. The difference isn’t talent — it’s who’s in your corner.
      </p>

      <div className="rp__mentorSplit">
        <div className="rp__phone">
          <div className="rp__phoneHead">
            <span className="rp__phoneAvatar">IIT</span>
            <span className="rp__phoneWho">
              <strong>Your IITian Mentor</strong>
              <em>online</em>
            </span>
          </div>
          <div className="rp__phoneBody">
            <p className="rp__chat rp__chat--out">
              Bhaiya, {chatChapter} Q17 nahi ho raha 😩<time>10:42 PM ✓✓</time>
            </p>
            <p className="rp__chat rp__chat--in">
              Photo bhejo — 2 min mein clear karte hain 💡<time>10:43 PM</time>
            </p>
            <p className="rp__chatCall">Voice call · 6 min</p>
            <p className="rp__chat rp__chat--out">
              Samajh aa gaya!! 🔥 Thank you bhaiya<time>10:50 PM ✓✓</time>
            </p>
            <p className="rp__chat rp__chat--in">
              Bas aise hi daily. Kal agla chapter 💪<time>10:51 PM</time>
            </p>
          </div>
        </div>

        <div className="rp__mentorHero">
          <h3>
            An IITian mentor
            <br />
            in your pocket — <em>on WhatsApp</em>
          </h3>
          <p>
            Not a helpline. Not a bot. A real IITian who has cracked this exact exam, personally
            connected with you on WhatsApp and <strong>just one call away</strong> — whenever a
            doubt, a bad mock or a bad day hits.
          </p>
          <ul className="rp__mentorPromises">
            <li>
              <Tick />
              Doubts cleared before they pile up
            </li>
            <li>
              <Tick />
              Someone who notices when you skip a day
            </li>
            <li>
              <Tick />
              A calm voice when self-doubt gets loud
            </li>
          </ul>
        </div>
      </div>

      <div className="rp__mentorGrid">
        {FEATURES.map((f) => (
          <div key={f.title}>
            <span className="rp__mentorIcon">
              <CardIcon name={f.icon} />
            </span>
            <h4>{f.title}</h4>
            <p>{f.body}</p>
          </div>
        ))}
      </div>

      <div className="rp__mentorCompare">
        <div className="rp__mentorAlone">
          <h4>Preparing alone</h4>
          <ul>
            <li>Stuck on one doubt for two days</li>
            <li>Hours hunting for the “right” lecture</li>
            <li>Hundreds of random questions, no idea which matter</li>
            <li>Skip a day — nobody notices, nobody asks</li>
          </ul>
        </div>
        <div className="rp__mentorWith">
          <h4>With a JEESociety mentor</h4>
          <ul>
            <li>Send it on WhatsApp — sorted with your mentor</li>
            <li>One lecture, already picked for you</li>
            <li>30 questions per chapter that actually count</li>
            <li>An IITian checking in and keeping you on track</li>
          </ul>
        </div>
      </div>

      <p className="rp__mentorFoot">
        <span>JEESociety · JEE Penultimate Test — Performance &amp; Improvement Report</span>
        <strong>Join JEESociety Mentorship → jeesociety.in</strong>
      </p>
    </section>
  );
}
