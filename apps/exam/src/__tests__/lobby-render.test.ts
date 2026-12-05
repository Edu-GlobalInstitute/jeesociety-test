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
 * The begin button is the other half. In the rolling window it is no longer
 * gated on a clock — there is nothing to wait for — but it is still gated on
 * the acknowledgement, because pressing it starts a clock that cannot be
 * stopped or restarted.
 */

const OPENS = Date.UTC(2026, 10, 29, 3, 30, 0);
const CLOSES = OPENS + 3 * 24 * 60 * 60_000;
const MINUTES = 180;

function status(overrides: Partial<TestStatusResponse> = {}): TestStatusResponse {
  return {
    testId: 4,
    name: 'JEESociety Scholarship Test',
    startsAt: OPENS,
    endsAt: CLOSES,
    lobbyOpensAt: OPENS,
    durationMinutes: MINUTES,
    deadlineAt: null,
    serverTime: OPENS,
    paperUrl: '/papers/test-4-abc123.json',
    paid: true,
    examOpen: true,
    attempt: {
      id: 'a1',
      status: 'registered',
      revision: 0,
      startedAt: null,
      submittedAt: null,
      receipt: null,
    },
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
    const html = render(OPENS + 60_000);
    expect(html).toContain('General instructions');
    expect(html).toContain('JEESociety Scholarship Test');
    expect(html).toContain('Read this before you begin.');
  });

  it('quotes the marking scheme and this paper&#x27;s own length', () => {
    const html = render(OPENS + 60_000);
    expect(html).toContain(`${PAPER.totalCount} questions`);
    expect(html).toContain(`${PAPER.maxMarks} marks`);
    expect(html).toContain(`${MINUTES} minutes`);
    expect(html).toContain(`${MCQ_MARKS.correct} for a correct answer`);
  });

  /*
   * A 90-minute mock must not tell a student it is three hours long. The
   * length is the test's own duration — NOT the width of the window, which in
   * a rolling test is days and would read as 4,320 minutes.
   */
  it('takes the length from the duration, not the width of the window', () => {
    const html = render(OPENS + 60_000, { durationMinutes: 90 });
    expect(html).toContain('90 minutes');
    expect(html).not.toContain('180 minutes');
  });

  /*
   * The clip, said in advance. A student beginning 40 minutes before the
   * window closes gets 40 minutes, and finding that out from a timer that
   * reads wrong would be the cruellest way to learn it.
   */
  it('warns a late starter that their time is cut short by the close', () => {
    const html = render(CLOSES - 40 * 60_000);
    expect(html).toContain('40 minutes');
    expect(html).toContain('no paper runs past that');
  });

  it('tells a student their clock has not started yet', () => {
    const html = render(OPENS + 60_000);
    expect(html).toContain('Your clock starts when you press begin');
  });

  it('states that this is their one attempt', () => {
    const html = render(OPENS + 60_000);
    expect(html).toContain('once');
    expect(html).toContain('this is my one attempt');
  });

  /*
   * Rendered from PALETTE_LEGEND, so this asserts the legend is complete
   * rather than restating it: a sixth state added to the navigator appears
   * here without anyone remembering to add it.
   */
  it('shows every state the navigator can draw', () => {
    const html = render(OPENS + 60_000);
    for (const item of PALETTE_LEGEND) {
      // `&` arrives escaped in the markup, as it must.
      expect(html).toContain(item.label.replace(/&/g, '&amp;'));
      expect(html).toContain(`pal-badge--${item.status}`);
    }
  });

  it('keeps the button shut before the window opens', () => {
    const html = render(OPENS - 125_000);
    expect(html).toContain('This test opens');
    expect(html).toContain('Not open yet');
    expect(html).toContain('disabled');
  });

  it('keeps the button shut once the window has closed', () => {
    const html = render(CLOSES + 60_000);
    expect(html).toContain('disabled');
  });

  /*
   * Open, but the box is unticked: still shut. The acknowledgement is the
   * point of the screen, so it cannot be the thing that is skipped.
   */
  it('still refuses once open until the box is ticked', () => {
    const html = render(OPENS + 1000);
    expect(html).toContain('You have');
    expect(html).toContain(`Start my ${MINUTES} minutes`);
    expect(html).toContain('disabled');
    expect(html).toContain('Tick the box above to begin.');
  });

  it('keeps the device checks on the page', () => {
    const html = render(OPENS + 60_000);
    expect(html).toContain('Checks on this device');
    expect(html).toContain('Your answers can reach our servers');
  });
});
