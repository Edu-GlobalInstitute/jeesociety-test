import { describe, expect, it } from 'vitest';
import { figureUrls, hasMath, parseSegments } from '../content.js';

/**
 * Splitting question prose from maths.
 *
 * This runs over every question body 10,000 students read, and the failure it
 * guards against is specific: a body that renders as nothing, or as less than
 * the author typed. Every case below is a way that could happen — an unpaired
 * dollar, a price in rupees, a formula longer than expected — and in each the
 * rule is the same: show the author's characters rather than swallow them.
 */

describe('parseSegments', () => {
  it('returns plain prose as a single text run', () => {
    expect(parseSegments('A block slides down a ramp.')).toEqual([
      { kind: 'text', value: 'A block slides down a ramp.' },
    ]);
  });

  it('splits a formula out of the prose around it', () => {
    expect(parseSegments('Given $v^2 = u^2 + 2as$, find v.')).toEqual([
      { kind: 'text', value: 'Given ' },
      { kind: 'math', value: 'v^2 = u^2 + 2as' },
      { kind: 'text', value: ', find v.' },
    ]);
  });

  it('handles several formulas in one body', () => {
    const segments = parseSegments('If $a=1$ and $b=2$ then?');
    expect(segments.filter((s) => s.kind === 'math').map((s) => s.value)).toEqual(['a=1', 'b=2']);
  });

  /**
   * The case that would otherwise eat a question. An author who types one `$`
   * must still get the rest of their stem.
   */
  it('keeps an unpaired dollar as text rather than swallowing the rest', () => {
    const segments = parseSegments('The cost is $500 for the whole course.');
    expect(segments).toEqual([{ kind: 'text', value: 'The cost is $500 for the whole course.' }]);
  });

  it('treats an escaped dollar as a literal one', () => {
    expect(parseSegments('Priced at \\$40 exactly.')).toEqual([
      { kind: 'text', value: 'Priced at $40 exactly.' },
    ]);
  });

  it('does not treat an empty pair as maths', () => {
    expect(parseSegments('nothing $$ here')).toEqual([
      { kind: 'text', value: 'nothing $$ here' },
    ]);
  });

  it('keeps a run longer than the cap as text', () => {
    const long = 'x'.repeat(500);
    const segments = parseSegments(`$${long}$`);
    expect(segments.every((segment) => segment.kind === 'text')).toBe(true);
  });

  /** Line breaks are the author's, and the renderer preserves them in CSS. */
  it('preserves newlines inside a text run', () => {
    expect(parseSegments('Statement I\nStatement II')).toEqual([
      { kind: 'text', value: 'Statement I\nStatement II' },
    ]);
  });

  it('round-trips every character of a mixed body', () => {
    const body = 'Let $x = 1$ and cost $5, then $y = 2$ ends.';
    const rebuilt = parseSegments(body)
      .map((segment) => (segment.kind === 'math' ? `$${segment.value}$` : segment.value))
      .join('');
    expect(rebuilt).toBe(body);
  });
});

describe('hasMath', () => {
  it('is false for prose and true for a formula', () => {
    expect(hasMath('no maths here')).toBe(false);
    expect(hasMath('some $x^2$ maths')).toBe(true);
    expect(hasMath('a $5 note')).toBe(false);
  });
});

describe('figureUrls', () => {
  it('collects question, option and solution figures without duplicates', () => {
    expect(
      figureUrls([
        {
          imageUrl: '/papers/images/a',
          solutionImageUrl: '/papers/images/s',
          options: [{ imageUrl: '/papers/images/b' }, { imageUrl: null }],
        },
        // The same figure reused by two questions is fetched once.
        { imageUrl: '/papers/images/a', options: [] },
      ]),
    ).toEqual(['/papers/images/a', '/papers/images/s', '/papers/images/b']);
  });

  it('is empty for a paper with no figures', () => {
    expect(figureUrls([{ options: [{ body: 'x' } as never] }])).toEqual([]);
  });
});
