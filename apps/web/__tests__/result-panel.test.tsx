import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ResultPanel } from '../app/register/ResultPanel';

/**
 * What a student is shown after the paper, on either side of the launch.
 *
 * The panel itself is not the lock — GET /results/:testId re-checks
 * `tests.results_released_at` before it returns a mark, so a student who types
 * the scorecard URL in early gets a receipt whatever this renders. What is
 * checked here is the thing a UI can get wrong on its own: offering a door
 * before there is anything behind it, and sending a student to the wrong
 * test's result once there is.
 */

const SUBMITTED = '2026-11-29T07:30:00Z';

function render(props: Partial<Parameters<typeof ResultPanel>[0]> = {}): string {
  return renderToStaticMarkup(
    <ResultPanel
      testId={4}
      released={false}
      submittedAt={SUBMITTED}
      receipt="JEE-4-1"
      {...props}
    />,
  );
}

describe('before an admin launches results', () => {
  /**
   * The one thing this panel must not do. A link rendered early is a student
   * clicking it, reading "results will be published", and concluding something
   * is broken — on the morning they are most primed to think so.
   */
  it('offers no way through to the scorecard', () => {
    expect(render()).not.toContain('/scorecard');
  });

  it('confirms the paper arrived, with the receipt to quote', () => {
    const html = render();
    expect(html).toContain('Your paper is submitted');
    expect(html).toContain('JEE-4-1');
  });

  /**
   * No score, and nothing a score can be read out of. A count of correct
   * answers is a mark in another form, and results are announced for everyone
   * at once or not at all.
   */
  it('says when results come rather than what is in them', () => {
    const html = render();
    expect(html).toContain('at the same moment');
    expect(html).not.toMatch(/correct|marks|score|rank|percentile/i);
  });

  /**
   * Auto-submit finalises an abandoned attempt ten minutes after the window
   * shuts, so between the two there is an attempt with no submitted_at. The
   * student sees the same panel, worded for what the records actually say.
   */
  it('does not invent a receipt for a paper that was never submitted', () => {
    const html = render({ submittedAt: null, receipt: null });
    expect(html).toContain('This test is over');
    expect(html).not.toContain('Receipt');
    // Nothing should render the string "null".
    expect(html).not.toContain('null');
  });
});

describe('once results are launched', () => {
  it('opens the scorecard for the test it was given, not the current one', () => {
    expect(render({ released: true })).toContain('/scorecard?testId=4');
    expect(render({ released: true, testId: 12 })).toContain('/scorecard?testId=12');
  });

  it('stops telling the student to wait', () => {
    const html = render({ released: true });
    expect(html).toContain('Your result is out');
    expect(html).not.toContain('at the same moment');
  });
});
