import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MCQ_MARKS, PAPER, type TestStatusResponse } from '@jee/shared';
import { Lobby } from '../screens/Lobby.js';
import { PALETTE_LEGEND } from '../components/Navigator.js';
import type { ServerClock } from '../lib/clock.js';

/**
 * The instructions a student agrees to before the clock starts.
 *
 * Asserted on the rendered output rather than on props, because the thing that
 * matters here is what is in front of someone who is about to be marked on it:
 * the marking scheme, the length of this particular paper, and a legend that
 * matches the navigator they are about to use.
 *
 * The begin button is the other half. It is off until the paper opens *and*
 * the box is ticked, and a page that let a student in early would be handing
 * out a key the server has not released.
 */

const START = Date.UTC(2026, 10, 29, 3, 30, 0);
const MINUTES = 180;

function status(overrides: Partial<TestStatusResponse> = {}): TestStatusResponse {
  return {
    testId: 4,
    name: 'JEESociety Scholarship Test',
    startsAt: START,
    endsAt: START + MINUTES * 60_000,
    lobbyOpensAt: START - 30 * 60_000,
    serverTime: START - 5 * 60_000,
    paperUrl: '/papers/test-4-abc123.json',
    paid: true,
    examOpen: true,
    attempt: { id: 'a1', status: 'registered', revision: 0, submittedAt: null, receipt: null },
    ...overrides,
  } as TestStatusResponse;
}

function render(at: number, overrides: Partial<TestStatusResponse> = {}) {
  const clock: ServerClock = { now: () => at, offsetMs: 0, rttMs: 0 };
  return renderToStaticMarkup(
    createElement(Lobby, { status: status(overrides), clock, onReady: () => {} }),
  );
}

describe('the instructions screen', () => {
  it('names itself and the test it is for', () => {
    const html = render(START - 5 * 60_000);
    expect(html).toContain('General instructions');
    expect(html).toContain('JEESociety Scholarship Test');
    expect(html).toContain('Read this before you begin.');
  });

  it('quotes the marking scheme and this paper&#x27;s own length', () => {
    const html = render(START - 5 * 60_000);
    expect(html).toContain(`${PAPER.totalCount} questions`);
    expect(html).toContain(`${PAPER.maxMarks} marks`);
    expect(html).toContain(`${MINUTES} minutes`);
    expect(html).toContain(`${MCQ_MARKS.correct} for a correct answer`);
  });

  /*
   * A 90-minute mock must not tell a student it is three hours long. The
   * length is read off this test's window, not off a constant.
   */
  it('takes the length from the window rather than a constant', () => {
    const html = render(START - 60_000, { endsAt: START + 90 * 60_000 });
    expect(html).toContain('90 minutes');
    expect(html).not.toContain('180 minutes');
  });

  /*
   * Rendered from PALETTE_LEGEND, so this asserts the legend is complete
   * rather than restating it: a sixth state added to the navigator appears
   * here without anyone remembering to add it.
   */
  it('shows every state the navigator can draw', () => {
    const html = render(START - 60_000);
    for (const item of PALETTE_LEGEND) {
      // `&` arrives escaped in the markup, as it must.
      expect(html).toContain(item.label.replace(/&/g, '&amp;'));
      expect(html).toContain(`pal-badge--${item.status}`);
    }
  });

  it('counts down and keeps the button shut before the paper opens', () => {
    const html = render(START - 125_000);
    expect(html).toContain('The paper opens in');
    expect(html).toContain('00:02:05');
    expect(html).toContain('Opens in');
    expect(html).toContain('disabled');
    expect(html).not.toContain('Begin the paper');
  });

  /*
   * Open, but the box is unticked: still shut. The acknowledgement is the
   * point of the screen, so it cannot be the thing that is skipped.
   */
  it('still refuses once open until the box is ticked', () => {
    const html = render(START + 1000);
    expect(html).toContain('The paper is open');
    expect(html).toContain('Begin the paper');
    expect(html).toContain('disabled');
    expect(html).toContain('Tick the box above to begin.');
  });

  it('keeps the device checks on the page', () => {
    const html = render(START - 60_000);
    expect(html).toContain('Checks on this device');
    expect(html).toContain('Your answers can reach our servers');
  });
});
