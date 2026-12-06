// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { QuestionReview, type ReviewQuestion } from '../app/scorecard/QuestionReview';
import { API_BASE } from '../lib/api';

/**
 * The question-by-question review on the scorecard.
 *
 * Two things are load-bearing and both are checked here rather than eyeballed.
 * First, that an outcome is never carried by colour alone — a scorecard gets
 * printed in grayscale and handed to a parent. Second, that a solution renders
 * with its formulas typeset and its figure drawn, because a solution a student
 * cannot read is the same as no solution at all.
 */

function question(overrides: Partial<ReviewQuestion> = {}): ReviewQuestion {
  return {
    id: 'q1',
    subject: 'physics',
    chapter: 'Electrostatics',
    topic: 'Gauss law',
    difficulty: 'moderate',
    kind: 'scq',
    body: 'A body starts from rest.',
    imageUrl: null,
    options: [
      { key: 'A', body: '10 m' },
      { key: 'B', body: '25 m' },
    ],
    unit: null,
    yourAnswer: 'B',
    correctAnswer: 'A',
    outcome: 'wrong',
    marks: -1,
    marksCorrect: 4,
    marksWrong: -1,
    solutionText: null,
    solutionImageUrl: null,
    ...overrides,
  };
}

const markup = (review: ReviewQuestion[]) =>
  renderToStaticMarkup(<QuestionReview review={review} />);

describe('outcomes', () => {
  /** Colour is never the only channel: the word is in the markup too. */
  it('states each outcome in words, not only in colour', () => {
    const html = markup([
      question({ id: 'q1', outcome: 'correct', marks: 4 }),
      question({ id: 'q2', outcome: 'wrong', marks: -1 }),
      question({ id: 'q3', outcome: 'unattempted', marks: 0, yourAnswer: null }),
    ]);
    expect(html).toContain('Correct');
    expect(html).toContain('Wrong');
    expect(html).toContain('Not attempted');
  });

  it('shows the marks each question moved, with a sign', () => {
    const html = markup([question({ outcome: 'correct', marks: 4 })]);
    expect(html).toContain('+4');
  });

  it('labels which option was the right one and which the student picked', () => {
    const html = markup([question()]);
    expect(html).toContain('Correct answer');
    expect(html).toContain('Your answer');
  });

  /** When they were right, only one row is marked — not two contradicting ones. */
  it('marks a single option when the student answered correctly', () => {
    const html = markup([question({ yourAnswer: 'A', outcome: 'correct', marks: 4 })]);
    expect(html.match(/rv__option--correct/g)).toHaveLength(1);
    expect(html).not.toContain('rv__option--yours');
  });

  it('renders an integer question as your answer against the correct one', () => {
    const html = markup([
      question({
        kind: 'integer',
        options: [],
        unit: 'm/s',
        yourAnswer: '12.0',
        correctAnswer: '12',
        outcome: 'correct',
        marks: 4,
      }),
    ]);
    // Verbatim, so a disputed mark can be checked against what they typed.
    expect(html).toContain('12.0');
    expect(html).toContain('m/s');
  });

  it('shows a dash where a question was never attempted', () => {
    const html = markup([
      question({ kind: 'integer', options: [], yourAnswer: null, outcome: 'unattempted', marks: 0 }),
    ]);
    expect(html).toContain('—');
  });

  it('renders nothing at all for an empty review', () => {
    expect(markup([])).toBe('');
  });
});

describe('content', () => {
  it('typesets formulas in the question body', () => {
    const html = markup([question({ body: 'Given $v = u + at$, find v.' })]);
    expect(html).toContain('katex');
    expect(html).not.toContain('$v = u + at$');
  });

  it('draws a question figure', () => {
    const html = markup([question({ imageUrl: '/papers/images/abc' })]);
    // Resolved against the API base: a bare path resolves against the site,
    // where /papers/images does not exist, and the figure is a broken image.
    expect(html).toContain(`src="${API_BASE}/papers/images/abc"`);
    expect(html).not.toContain('src="/papers/images/abc"');
  });

  it('draws a figure on an option that has one', () => {
    const html = markup([
      question({ options: [{ key: 'A', body: '', imageUrl: '/papers/images/opta' }] }),
    ]);
    expect(html).toContain(`src="${API_BASE}/papers/images/opta"`);
  });

  it('offers a solution only where there is one', () => {
    expect(markup([question({ solutionText: 'Because.' })])).toContain('Show solution');
    expect(markup([question()])).not.toContain('Show solution');
  });
});

/* -------------------------------------------------------------------------- */

describe('opening a solution', () => {
  let container: HTMLDivElement | null = null;

  // React only runs effects synchronously inside act() when it is told it is in
  // a test environment; without this it warns on every render.
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  afterEach(() => {
    container?.remove();
    container = null;
  });

  function mount(review: ReviewQuestion[]) {
    container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    act(() => {
      root.render(<QuestionReview review={review} />);
    });
    return container;
  }

  function clickText(node: HTMLElement, text: string) {
    const button = [...node.querySelectorAll('button')].find((b) => b.textContent?.includes(text));
    if (!button) throw new Error(`no button containing "${text}"`);
    act(() => {
      button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
  }

  it('reveals the solution, its formulas and its figure on click', () => {
    const node = mount([
      question({
        solutionText: 'From $v^2 = u^2 + 2as$ the answer follows.',
        solutionImageUrl: '/papers/images/sol',
      }),
    ]);

    // Collapsed to begin with: 75 open solutions is a wall nobody reads.
    expect(node.querySelector('.rv__solution')).toBeNull();

    clickText(node, 'Show solution');

    const solution = node.querySelector('.rv__solution');
    expect(solution).not.toBeNull();
    expect(solution!.querySelector('.katex')).not.toBeNull();
    expect(solution!.querySelector('img')?.getAttribute('src'))
      .toBe(`${API_BASE}/papers/images/sol`);

    clickText(node, 'Hide solution');
    expect(node.querySelector('.rv__solution')).toBeNull();
  });

  it('filters down to the questions the student got wrong', () => {
    const node = mount([
      question({ id: 'q1', outcome: 'correct', marks: 4 }),
      question({ id: 'q2', outcome: 'wrong', marks: -1 }),
      question({ id: 'q3', outcome: 'unattempted', marks: 0, yourAnswer: null }),
    ]);
    expect(node.querySelectorAll('.rv').length).toBe(3);

    clickText(node, 'Wrong');
    const shown = node.querySelectorAll('.rv');
    expect(shown.length).toBe(1);
    expect(shown[0]!.className).toContain('rv--wrong');
  });

  /**
   * Numbering follows the paper, not the filter. "Q43" has to mean the same
   * thing on the scorecard as it did on the day.
   */
  it('keeps paper numbering when filtered', () => {
    const node = mount([
      question({ id: 'q1', outcome: 'correct', marks: 4 }),
      question({ id: 'q2', outcome: 'correct', marks: 4 }),
      question({ id: 'q3', outcome: 'wrong', marks: -1 }),
    ]);
    clickText(node, 'Wrong');
    expect(node.querySelector('.rv__num')?.textContent).toBe('Q3');
  });
});
