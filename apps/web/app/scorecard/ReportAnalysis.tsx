'use client';

import { Fragment } from 'react';
import {
  CORE_CHAPTERS_OVERALL,
  CORE_CHAPTER_TOTALS,
  buildReport,
  studyOrderFor,
  type ChapterOpportunity,
  type Report,
  type ReportInput,
  type SubjectReport,
} from '@jee/shared';

/**
 * The analysis that follows the scorecard and the solutions.
 *
 * Structured as pages rather than one scroll, because this is a document before
 * it is a screen: per subject, a question-by-question page and an opportunity
 * page, then the mentorship page last. On screen the pages run together; the
 * print stylesheet turns each `.rp__page` into a sheet of paper, which is how
 * the download works — there is no second rendering path to keep in step.
 *
 * Every number comes from `buildReport` in @jee/shared, which is tested on the
 * property this document lives or dies by: scored plus recoverable equals the
 * marks that were available.
 */

const SUBJECT_LABEL: Record<SubjectReport['subject'], string> = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  maths: 'Mathematics',
};

const DIFFICULTY_LABEL: Record<string, string> = {
  easy: 'Easy',
  moderate: 'Moderate',
  tough: 'Tough',
};

const OUTCOME_MARK: Record<string, string> = {
  correct: '✓',
  wrong: '✗',
  unattempted: '–',
};

const OUTCOME_WORD: Record<string, string> = {
  correct: 'Correct',
  wrong: 'Wrong',
  unattempted: 'Skipped',
};

/** +5 reads better than 5 when the whole column is a gain. */
const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/* ========================================================================== */
/* Page 1 of each subject — all 25 questions                                  */
/* ========================================================================== */

function QuestionTable({ subject }: { subject: SubjectReport }) {
  return (
    <section className="rp__page">
      <header className="rp__head">
        <h2 className="rp__title">{SUBJECT_LABEL[subject.subject]} — question by question</h2>
        <p className="rp__sub">
          {subject.counts.correct} correct · {subject.counts.wrong} wrong ·{' '}
          {subject.counts.unattempted} skipped · <strong>{subject.scored}</strong> of{' '}
          {subject.maxMarks} marks
        </p>
      </header>

      <table className="rp__table rp__table--questions">
        <thead>
          <tr>
            <th className="rp__num">Q</th>
            <th>Chapter</th>
            <th>Topic</th>
            <th className="rp__mid">Level</th>
            <th className="rp__mid">Result</th>
            <th className="rp__num">Marks</th>
          </tr>
        </thead>
        <tbody>
          {subject.questions.map((q) => (
            <tr key={q.id} className={`rp__row rp__row--${q.outcome}`}>
              <td className="rp__num tnum">{q.number}</td>
              <td>{q.chapter ?? '—'}</td>
              <td className="rp__topic">{q.topic ?? '—'}</td>
              <td className="rp__mid">
                <span className={`rp__level rp__level--${q.difficulty ?? 'unknown'}`}>
                  {DIFFICULTY_LABEL[q.difficulty ?? ''] ?? '—'}
                </span>
              </td>
              {/* Symbol and word together: a printed report is read in
                  grayscale, and a tick alone is not an accessible answer. */}
              <td className="rp__mid">
                <span aria-hidden="true" className="rp__glyph">
                  {OUTCOME_MARK[q.outcome]}
                </span>{' '}
                <span className="rp__outcomeWord">{OUTCOME_WORD[q.outcome]}</span>
              </td>
              <td className="rp__num tnum">{q.marks > 0 ? `+${q.marks}` : q.marks}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={5}>Total</td>
            <td className="rp__num tnum">
              <strong>{subject.scored}</strong>
            </td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}

/* ========================================================================== */
/* Page 2 of each subject — the core chapters, and what they are worth         */
/* ========================================================================== */

function OpportunityPage({ subject }: { subject: SubjectReport }) {
  const totals = CORE_CHAPTER_TOTALS[subject.subject];
  // Three states, not two. A chapter this paper never asked is not a chapter
  // the student got right, and the page must not imply it is: 25 questions
  // cannot cover seven chapters and the rest of the syllabus too.
  const missedCore = subject.coreChapters.filter((c) => c.asked > 0 && c.missed > 0);
  const cleanCore = subject.coreChapters.filter((c) => c.asked > 0 && c.missed === 0);
  const unaskedCore = subject.coreChapters.filter((c) => c.asked === 0);
  const unaskedMarks = unaskedCore.reduce((sum, c) => sum + c.core.availableMarks, 0);
  // Order the advice by what it is worth to this student, not by the table.
  const advice = [...missedCore].sort((a, b) => b.recoverable - a.recoverable);
  // Footed from the rows the table actually prints, so the column and its
  // total cannot drift apart.
  const coreTotals = subject.coreChapters.reduce(
    (sum, c) => ({
      asked: sum.asked + c.asked,
      correct: sum.correct + c.correct,
      wrong: sum.wrong + c.wrong,
      unattempted: sum.unattempted + c.unattempted,
    }),
    { asked: 0, correct: 0, wrong: 0, unattempted: 0 },
  );

  return (
    <section className="rp__page">
      <header className="rp__head">
        <h2 className="rp__title">
          {SUBJECT_LABEL[subject.subject]} — the core chapters you can still win
        </h2>
        <p className="rp__sub">
          These seven chapters carry {totals.shareOfSection}. This paper asked{' '}
          <strong>{coreTotals.asked}</strong>{' '}
          {coreTotals.asked === 1 ? 'question' : 'questions'} from them —{' '}
          {coreTotals.correct} correct · {coreTotals.wrong} wrong ·{' '}
          {coreTotals.unattempted} skipped. All seven are listed below, including the{' '}
          {unaskedCore.length > 0
            ? `${unaskedCore.length} this paper did not reach`
            : 'ones you already have'}
          .
        </p>
      </header>

      <table className="rp__table rp__table--core">
        <thead>
          <tr>
            <th>Core chapter</th>
            <th className="rp__num">Asked</th>
            <th className="rp__num">Correct</th>
            <th className="rp__num">Wrong</th>
            <th className="rp__num">Skipped</th>
            <th className="rp__mid">Level</th>
            <th className="rp__mid">Priority</th>
            <th className="rp__num">Marks in JEE</th>
            <th className="rp__num">You can gain</th>
          </tr>
        </thead>
        <tbody>
          {subject.coreChapters.map((row) => {
            const state = row.asked === 0 ? 'absent' : row.missed > 0 ? 'gap' : 'clean';
            return (
              <tr key={row.chapter} className={`rp__row--${state}`}>
                <td>
                  {row.chapter}
                  {/* The paper's own wording, when it differs from ours — so a
                      student can find these questions in the table two pages
                      back instead of assuming the row is about something else. */}
                  {row.countedAs.some((name) => name !== row.chapter) ? (
                    <span className="rp__asked">asked as {row.countedAs.join(', ')}</span>
                  ) : null}
                </td>
                <td className="rp__num tnum">{row.asked > 0 ? row.asked : '—'}</td>
                {/* The three outcomes, not a single "missed": a chapter the
                    student skipped twice and a chapter they answered twice and
                    got wrong need different work, and the old column said the
                    same thing about both. */}
                <td className="rp__num tnum rp__count--correct">
                  {row.asked > 0 ? row.correct : '—'}
                </td>
                <td className="rp__num tnum rp__count--wrong">
                  {row.asked > 0 ? row.wrong : '—'}
                </td>
                <td className="rp__num tnum rp__count--skipped">
                  {row.asked > 0 ? row.unattempted : '—'}
                </td>
                <td className="rp__mid">
                  <span className={`rp__level rp__level--${row.core.difficulty.toLowerCase()}`}>
                    {row.core.difficulty}
                  </span>
                </td>
                <td className="rp__mid">
                  <span className={`rp__prio rp__prio--${row.core.priority.toLowerCase()}`}>
                    {row.core.priority}
                  </span>
                </td>
                {/* One decimal throughout: 4.0 beside 6.7 and 3.6, not a bare 4. */}
                <td className="rp__num tnum">{row.core.availableMarks.toFixed(1)}</td>
                <td className="rp__num tnum rp__gain">
                  {row.asked === 0 ? (
                    <span className="rp__absent">not on this paper</span>
                  ) : row.recoverable > 0 ? (
                    signed(row.recoverable)
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <td>All seven core chapters</td>
            <td className="rp__num tnum">{coreTotals.asked}</td>
            <td className="rp__num tnum">{coreTotals.correct}</td>
            <td className="rp__num tnum">{coreTotals.wrong}</td>
            <td className="rp__num tnum">{coreTotals.unattempted}</td>
            <td className="rp__mid" colSpan={2}>
              {totals.shareOfSection}
            </td>
            <td className="rp__num tnum">{totals.availableMarks.toFixed(1)}</td>
            <td className="rp__num tnum rp__gain">
              <strong>{signed(subject.recoverableFromCore)}</strong>
            </td>
          </tr>
        </tfoot>
      </table>

      {advice.length > 0 ? (
        <div className="rp__verdict">
          <h3 className="rp__verdictTitle">
            Study {advice.length === 1 ? 'this chapter' : `these ${advice.length} chapters`} and
            you add {signed(subject.recoverableFromCore)} marks in{' '}
            {SUBJECT_LABEL[subject.subject]}
          </h3>
          <ol className="rp__advice">
            {advice.map((row) => (
              <li key={row.chapter}>
                <span className="rp__adviceChapter">{row.chapter}</span>
                <span className="rp__adviceDetail">
                  {row.missed} of {row.asked}{' '}
                  {row.asked === 1 ? 'question' : 'questions'} missed
                  {' ('}
                  {[
                    row.wrong > 0 ? `${row.wrong} wrong` : null,
                    row.unattempted > 0 ? `${row.unattempted} skipped` : null,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  {')'}
                  {row.core ? ` · ${row.core.difficulty.toLowerCase()} · ${row.core.priority.toLowerCase()} priority` : ''}
                </span>
                <span className="rp__adviceGain tnum">{signed(row.recoverable)}</span>
              </li>
            ))}
          </ol>
          {cleanCore.length > 0 ? (
            <p className="rp__clean">
              Already solid: {cleanCore.map((c) => c.chapter).join(', ')}. Leave{' '}
              {cleanCore.length === 1 ? 'it' : 'them'} alone and spend the time above.
            </p>
          ) : null}
        </div>
      ) : cleanCore.length > 0 ? (
        <div className="rp__verdict rp__verdict--clean">
          <h3 className="rp__verdictTitle">
            Every core chapter this paper asked, you got right
          </h3>
          <p>
            Nothing in {cleanCore.map((c) => c.chapter).join(', ')} cost you a mark. The marks you
            can still win in {SUBJECT_LABEL[subject.subject]} are outside the seven.
          </p>
        </div>
      ) : (
        <div className="rp__verdict rp__verdict--clean">
          <h3 className="rp__verdictTitle">
            This paper asked none of the seven core {SUBJECT_LABEL[subject.subject]} chapters
          </h3>
          <p>
            So there is nothing to read off it about them — one 25-question section cannot cover
            seven chapters and the rest of the syllabus. They are still where{' '}
            {totals.shareOfSection.replace('of the section', 'of a real section')} sits, so the
            study order below is unchanged.
          </p>
        </div>
      )}

      {/* The seven are a JEE claim, not a claim about this paper. Printing what
          a chapter is worth in the exam, next to the fact that it went untested
          here, is the difference between a reference table and a scoreboard. */}
      {unaskedCore.length > 0 ? (
        <p className="rp__clean">
          Not on this paper, but still core:{' '}
          {unaskedCore.map((c) => c.chapter).join(', ')} — {unaskedMarks.toFixed(1)} marks a shift
          in JEE itself. This mock says nothing about{' '}
          {unaskedCore.length === 1 ? 'it' : 'them'} either way.
        </p>
      ) : null}

      <div className="rp__order">
        <strong>Study order — shortest and most certain first.</strong>{' '}
        {studyOrderFor(subject.subject)
          .map((c) => c.chapter)
          .join(' → ')}
      </div>

      {/* The gain column is the one number on this page a student will question,
          so the arithmetic behind it is printed beside it. */}
      <p className="rp__note">
        A wrong answer is worth <strong>5</strong> marks to fix, not 4 — you stop losing the
        penalty mark and gain the four. A skipped one is worth 4. Across all three subjects the 21
        core chapters are 21 of the syllabus's 54 units and carry{' '}
        {CORE_CHAPTERS_OVERALL.shareOfPaper} — about {CORE_CHAPTERS_OVERALL.availableMarks} marks a
        shift.
      </p>
    </section>
  );
}

/* ========================================================================== */

export function ReportAnalysis({ review }: { review: ReportInput[] }) {
  if (review.length === 0) return null;
  const report: Report = buildReport(review);

  return (
    <div className="rp">
      {report.subjects.map((subject) => (
        <Fragment key={subject.subject}>
          <QuestionTable subject={subject} />
          <OpportunityPage subject={subject} />
        </Fragment>
      ))}
    </div>
  );
}

export type { ChapterOpportunity };
