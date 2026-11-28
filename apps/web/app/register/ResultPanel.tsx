'use client';

import { WhatsAppInvite } from './WhatsAppInvite';

/**
 * After the paper: the wait, then the scorecard.
 *
 * This state did not exist. A result lived at /scorecard, which nothing on the
 * site linked to — so a student who had sat the paper came back to /register,
 * was told to open the waiting room for a test that was already over, and had
 * no path to their own result at all.
 *
 * The two states here are the two the server has, and the gate between them is
 * `tests.results_released_at` — set by an admin on /admin/results and by
 * nothing else. Before that there is nothing to show but the receipt: no
 * score, no count of correct answers, no "you did well". Results are announced
 * for everyone at once, and anything a mark can be inferred from is an early
 * release by another name. After it, this is one button.
 *
 * `released` is the only thing this component is trusted with, and it is not
 * the lock: GET /results/:testId checks the same column before it parts with a
 * single mark, so a student who guesses the scorecard URL early is still
 * handed a receipt. This decides what a button says, not who may see a score.
 *
 * It does not poll. The announcement goes out by email and on the WhatsApp
 * channel; a page quietly refreshing itself for days would be a worse way to
 * find out than being told.
 */
export interface ResultPanelProps {
  testId: number;
  /** `tests.results_released_at` is set — an admin has launched results. */
  released: boolean;
  /** Null until the attempt is finalised, including by auto-submit. */
  submittedAt: string | null;
  receipt: string | null;
}

export function ResultPanel({ testId, released, submittedAt, receipt }: ResultPanelProps) {
  if (released) {
    return (
      <section className="reg__panel">
        <p className="reg__done">
          <span className="reg__tick" aria-hidden="true">✓</span>
          Your result is out
        </p>
        <p className="prose">
          Your score subject by subject, and the question-by-question report:
          every question of the paper with what you answered, the correct
          answer, the worked solution, and the chapters your marks went to.
        </p>
        <a
          className="btn btn--mark reg__pay reg__open"
          href={`/scorecard?testId=${testId}`}
        >
          Open your scorecard
        </a>
        <WhatsAppInvite />
      </section>
    );
  }

  return (
    <section className="reg__panel">
      <p className="reg__done">
        <span className="reg__tick" aria-hidden="true">✓</span>
        {submittedAt ? 'Your paper is submitted' : 'This test is over'}
      </p>
      <p className="prose">
        {submittedAt
          ? 'Marking is under way. Results are published for everyone at the same moment '
            + 'rather than paper by paper, so there is nothing to refresh for — we will '
            + 'tell you by email and on the WhatsApp channel the moment they are out.'
          : 'Our records show no submitted paper for your account on this test. If you '
            + 'sat it and believe this is wrong, write to us before results are '
            + 'published.'}
      </p>

      {submittedAt ? (
        <>
          <dl className="reg__wait">
            <dt>Receipt</dt>
            <dd className="tnum">{receipt ?? '—'}</dd>
            <dt>Submitted</dt>
            <dd className="tnum">
              {new Date(submittedAt).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </dd>
          </dl>
          <p className="reg__fine">
            Keep your receipt number. Quote it if you write to us about this paper.
          </p>
        </>
      ) : null}

      <WhatsAppInvite />
    </section>
  );
}
