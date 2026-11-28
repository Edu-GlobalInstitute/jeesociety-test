import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { Question } from '@jee/shared';
import { QuestionView } from '../components/QuestionView.js';

/**
 * What a student actually sees on the page.
 *
 * This exists because of a shipped bug it would have caught: figures were
 * compiled into the question body as Markdown (`![figure](url)`) on the
 * assumption that this client rendered Markdown. It never has — its only
 * dependencies were React — so every diagram reached the student as the
 * literal characters of its own URL. The assertions below are therefore about
 * the rendered output, not about the data: a figure must come out as an
 * `<img>`, and a formula must come out typeset.
 */

const noop = () => {};

function render(question: Question, value = '') {
  return renderToStaticMarkup(
    createElement(QuestionView, {
      question,
      number: 1,
      total: 75,
      value,
      onChange: noop,
    }),
  );
}

function scq(overrides: Partial<Extract<Question, { kind: 'scq' }>> = {}): Question {
  return {
    id: 'q1',
    kind: 'scq',
    subject: 'physics',
    body: 'A body starts from rest.',
    options: [
      { key: 'A', body: '10 m' },
      { key: 'B', body: '25 m' },
    ],
    ...overrides,
  };
}

describe('figures', () => {
  it('draws a question figure as an image', () => {
    const html = render(scq({ imageUrl: '/papers/images/abc123' }));
    expect(html).toContain('<img');
    expect(html).toContain('src="/papers/images/abc123"');
  });

  it('gives the figure alt text naming the question', () => {
    const html = render(scq({ imageUrl: '/papers/images/abc123' }));
    expect(html).toMatch(/alt="Figure for question 1"/);
  });

  it('draws a figure on an option that has one', () => {
    const html = render(
      scq({
        options: [
          { key: 'A', body: '', imageUrl: '/papers/images/opta' },
          { key: 'B', body: 'text only' },
        ],
      }),
    );
    expect(html).toContain('src="/papers/images/opta"');
    expect(html).toMatch(/alt="Option A"/);
  });

  it('draws no image when a question has no figure', () => {
    expect(render(scq())).not.toContain('<img');
  });

  /** The regression itself, stated so it cannot come back quietly. */
  it('never shows markdown image syntax to a student', () => {
    const html = render(scq({ body: 'See the diagram.', imageUrl: '/papers/images/abc123' }));
    expect(html).not.toContain('![figure]');
    expect(html).not.toContain('![');
  });

  it('renders a body that still contains markdown syntax as text, not markup', () => {
    // Should an old paper ever carry the previous format, it must be visible as
    // characters rather than silently swallowed — and must not become an <img>.
    const html = render(scq({ body: '![figure](/papers/images/old)' }));
    expect(html).not.toContain('<img');
    expect(html).toContain('/papers/images/old');
  });
});

describe('formulas', () => {
  it('typesets maths in the question body', () => {
    const html = render(scq({ body: 'Given $v = u + at$, find v.' }));
    expect(html).toContain('katex');
    // The delimiters themselves must not survive into what the student reads.
    expect(html).not.toContain('$v = u + at$');
  });

  it('typesets maths inside an option', () => {
    const html = render(scq({ options: [{ key: 'A', body: '$29.4$' }, { key: 'B', body: 'x' }] }));
    expect(html).toContain('katex');
  });

  it('leaves a lone dollar sign alone', () => {
    const html = render(scq({ body: 'A course costs $500 in total.' }));
    expect(html).toContain('$500');
    expect(html).not.toContain('katex');
  });

  /**
   * A malformed formula must degrade to readable characters, never to a blank
   * question: KaTeX runs with throwOnError disabled for exactly this.
   */
  it('still renders a question whose formula is malformed', () => {
    const html = render(scq({ body: 'Broken $\\frac{1}{$ here.' }));
    expect(html).toContain('question__body');
    expect(html.length).toBeGreaterThan(0);
  });

  it('renders plain prose without any katex markup', () => {
    expect(render(scq({ body: 'No maths at all here.' }))).not.toContain('katex');
  });
});

describe('integer questions', () => {
  it('shows the unit and typesets the stem', () => {
    const html = renderToStaticMarkup(
      createElement(QuestionView, {
        question: {
          id: 'q61',
          kind: 'integer',
          subject: 'maths',
          body: 'Evaluate $\\int_0^2 3x^2 dx$.',
          unit: 'units',
        },
        number: 61,
        total: 75,
        value: '',
        onChange: noop,
      }),
    );
    expect(html).toContain('katex');
    expect(html).toContain('units');
  });
});
