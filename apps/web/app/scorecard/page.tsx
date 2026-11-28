'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { buildReport } from '@jee/shared';
import { ApiError, api } from '../../lib/api';
import { QuestionReview, type ReviewQuestion } from './QuestionReview';
import { ReportAnalysis } from './ReportAnalysis';
import { MentorshipPage, ReportCover } from './ReportCover';
import '../auth.css';
// Before scorecard.css, so the page's own rules win where they overlap KaTeX's.
import 'katex/dist/katex.min.css';
import './scorecard.css';

/**
 * The student's scorecard.
 *
 * Two states, and the first matters as much as the second. Before results are
 * launched this is a receipt: submitted, when, and that marks are coming. It
 * shows no score, no answer key and no count of correct answers, because
 * results are announced for everyone at once and anything a mark can be
 * inferred from is an early release by another name.
 *
 * After the launch it is the scorecard a student expects from a national test:
 * subject by subject, then the total.
 *
 * What it deliberately never shows is where the student came: no rank, no
 * percentile, no cohort size, no band. Those columns exist in the database and
 * belong to the admin screens; the API does not send them here. A sixteen-year
 * -old reading this should be looking at the chapters they lost marks in, not
 * at a position in a queue of ten thousand.
 */

interface SubjectRow {
  correct: number;
  wrong: number;
  unattempted: number;
  marks: number;
}

interface Scorecard {
  testId: number;
  testName: string;
  status: string;
  receipt: string | null;
  submittedAt: string | null;
  submitted: boolean;
  released: boolean;
  message?: string;
  releasedAt?: string | null;
  score?: number | null;
  subjects?: Record<string, SubjectRow>;
  /** Present only once results are released — the API omits it before that. */
  review?: ReviewQuestion[];
  studentName?: string | null;
}

function Card() {
  const params = useSearchParams();
  const [data, setData] = useState<Scorecard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const testId = params.get('testId');
    if (!testId) {
      setError('No test was named in the link.');
      return;
    }
    api<Scorecard>(`/results/${testId}`)
      .then((next) => {
        setData(next);
        setError(null);
      })
      .catch((caught) => {
        if (caught instanceof ApiError && caught.status === 401) {
          window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
          return;
        }
        setError(
          caught instanceof ApiError && caught.status === 404
            ? 'We have no record of you sitting this test.'
            : caught instanceof Error
              ? caught.message
              : 'Could not load your result.',
        );
      });
  }, [params]);

  if (error) {
    return (
      <main className="auth">
        <div className="auth__card">
          <p className="msg msg--bad">{error}</p>
          <p className="auth__alt">
            <a href="/register">Back to your registration</a>
          </p>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="auth">
        <div className="auth__card">
          <p className="auth__sub">Loading…</p>
        </div>
      </main>
    );
  }

  /* ── Before the launch: a receipt, and nothing to infer a score from ──── */
  if (!data.released) {
    return (
      <main className="auth">
        <div className="auth__card">
          <p className="auth__eyebrow">{data.testName}</p>
          <h1 className="auth__title">
            {data.submitted ? 'Your paper is submitted' : 'No paper submitted'}
          </h1>
          <p className="auth__sub">{data.message}</p>

          {data.submitted ? (
            <dl className="sc__receipt">
              <dt>Receipt</dt>
              <dd className="tnum">{data.receipt ?? '—'}</dd>
              <dt>Submitted</dt>
              <dd className="tnum">
                {data.submittedAt
                  ? new Date(data.submittedAt).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })
                  : '—'}
              </dd>
            </dl>
          ) : null}

          <p className="auth__fine">
            Keep your receipt number. Quote it if you write to us about this paper.
          </p>
        </div>
      </main>
    );
  }

  /* ── After the launch: the scorecard ──────────────────────────────────── */
  const subjects = Object.entries(data.subjects ?? {});
  const totals = subjects.reduce(
    (sum, [, row]) => ({
      correct: sum.correct + row.correct,
      wrong: sum.wrong + row.wrong,
      unattempted: sum.unattempted + row.unattempted,
    }),
    { correct: 0, wrong: 0, unattempted: 0 },
  );

  const maxMarks = Object.keys(data.subjects ?? {}).length * 100 || 300;

  return (
    <main className="sc">
      <div className="sc__sheet">
        {/* Print-only: the cover sheet of the downloadable report. Hidden on
            screen, where a cover page in front of the thing you are already
            looking at would only be in the way. */}
        <ReportCover
          studentName={data.studentName ?? null}
          testName={data.testName}
          receipt={data.receipt}
          submittedAt={data.submittedAt}
          score={data.score ?? null}
          maxMarks={maxMarks}
          subjects={subjects.map(([label, row]) => ({
            label,
            correct: row.correct,
            wrong: row.wrong,
            unattempted: row.unattempted,
            marks: row.marks,
          }))}
        />

        <header className="sc__head">
          <p className="sc__eyebrow">{data.testName}</p>
          <h1 className="sc__title">Scorecard</h1>
          <p className="sc__receipt-line">
            Receipt <span className="tnum">{data.receipt ?? '—'}</span>
          </p>
          {/* window.print() rather than a generated PDF: the report is already
              laid out as pages by the print stylesheet, so there is one
              rendering path instead of two that can drift apart. Every browser
              offers "Save as PDF" from this dialog. */}
          <button type="button" className="sc__download" onClick={() => window.print()}>
            Download report (PDF)
          </button>
        </header>

        {/* The number a student looks for first, and the only total on this
            page that is about them rather than about a question. */}
        <div className="sc__headline">
          <div className="sc__big">
            <span className="sc__big-label">Your score</span>
            <span className="sc__big-value tnum">
              {data.score ?? '—'}
              <span className="sc__big-of"> / {maxMarks}</span>
            </span>
          </div>
        </div>

        <table className="sc__table">
          <thead>
            <tr>
              <th>Subject</th>
              <th className="sc__num">Correct</th>
              <th className="sc__num">Wrong</th>
              <th className="sc__num">Unattempted</th>
              <th className="sc__num">Marks</th>
            </tr>
          </thead>
          <tbody>
            {subjects.map(([subject, row]) => (
              <tr key={subject}>
                <td className="sc__subject">{subject}</td>
                <td className="sc__num tnum">{row.correct}</td>
                <td className="sc__num tnum">{row.wrong}</td>
                <td className="sc__num tnum">{row.unattempted}</td>
                <td className="sc__num tnum sc__marks">{row.marks}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td className="sc__subject">Total</td>
              <td className="sc__num tnum">{totals.correct}</td>
              <td className="sc__num tnum">{totals.wrong}</td>
              <td className="sc__num tnum">{totals.unattempted}</td>
              <td className="sc__num tnum sc__total">{data.score ?? '—'}</td>
            </tr>
          </tfoot>
        </table>

        <p className="sc__fine">
          Marking: +4 for a correct answer, −1 for a wrong one, 0 for an unattempted one.
        </p>

        {data.review ? <QuestionReview review={data.review} /> : null}

        {data.review && data.review.length > 0 ? (
          <>
            <ReportAnalysis review={data.review} />
            {/* The same figures the analysis prints. This used to re-derive the
                total from hardcoded 5s and 4s, which is a second source of
                truth for the one number the two pages must agree on — and
                wrong outright for a question marked other than +4/-1. */}
            <MentorshipPage report={buildReport(data.review)} />
          </>
        ) : null}
      </div>
    </main>
  );
}

export default function ScorecardPage() {
  return (
    <Suspense fallback={null}>
      <Card />
    </Suspense>
  );
}
