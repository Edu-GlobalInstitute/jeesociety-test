import { describe, expect, it } from 'vitest';
import type { TestStatusResponse } from '@jee/shared';
import { phaseFor } from '../App.js';

/**
 * Which screen a student is on.
 *
 * This is the whole event in one function: it decides whether someone sees the
 * coming-soon lock, the waiting room, the lobby, or the paper. It had no test,
 * which is how a student arriving after the start came to be parked on a screen
 * that promised to let them in and never could.
 *
 * The times are absolute instants from the server, and `now` is the
 * server-corrected clock — never the device's.
 */

const START = Date.UTC(2026, 11, 6, 3, 30, 0); // 6 Dec 2026, 09:00 IST
const LOBBY = START - 30 * 60_000;
const END = START + 180 * 60_000;

function status(overrides: Partial<TestStatusResponse> = {}): TestStatusResponse {
  return {
    testId: 1,
    name: 'JEESociety Scholarship Test',
    startsAt: START,
    endsAt: END,
    lobbyOpensAt: LOBBY,
    serverTime: START,
    paperUrl: 'https://test.jeesociety.in/api/papers/test-1-abc123def456.json',
    paid: true,
    examOpen: true,
    attempt: null,
    ...overrides,
  };
}

const attempt = (over: Partial<NonNullable<TestStatusResponse['attempt']>> = {}) => ({
  id: '00000000-0000-0000-0000-000000000001',
  status: 'registered',
  revision: 0,
  submittedAt: null,
  receipt: null,
  ...over,
});

describe('phaseFor', () => {
  it('locks everyone out until the test is live, whatever the clock says', () => {
    // D-037: the gate is tests.status, not the clock. Even mid-window.
    expect(phaseFor(status({ examOpen: false }), START + 60_000).name).toBe('locked');
    expect(phaseFor(status({ examOpen: false }), LOBBY - 1).name).toBe('locked');
  });

  it('holds a student before the waiting room opens', () => {
    expect(phaseFor(status(), LOBBY - 1).name).toBe('waiting');
  });

  it('opens the waiting room exactly at lobby_opens_at', () => {
    expect(phaseFor(status(), LOBBY).name).toBe('lobby');
    expect(phaseFor(status(), START - 1).name).toBe('lobby');
  });

  it('moves a registered student to the paper at the start instant', () => {
    expect(phaseFor(status({ attempt: attempt() }), START).name).toBe('starting');
  });

  /**
   * The bug this file was written for. Registration closes at `starts_at`
   * server-side, so this student cannot get in at all — and the waiting screen
   * they used to land on could never advance them, because its timer only runs
   * while now is between lobbyOpensAt and startsAt.
   */
  it('tells a student who arrives after the start that they missed it', () => {
    expect(phaseFor(status(), START).name).toBe('missed');
    expect(phaseFor(status(), START + 45 * 60_000).name).toBe('missed');
    expect(phaseFor(status(), END + 60_000).name).toBe('missed');
  });

  it('shows a submitted student their receipt, even after the test closes', () => {
    const done = status({
      examOpen: false,
      attempt: attempt({ submittedAt: new Date(END).toISOString(), receipt: 'JEE-1-ABC123' }),
    });
    const phase = phaseFor(done, END + 24 * 60 * 60_000);
    expect(phase.name).toBe('submitted');
    if (phase.name === 'submitted') expect(phase.receipt).toBe('JEE-1-ABC123');
  });

  it('prefers the receipt over the lock, so a closed test still shows it', () => {
    // Checked before examOpen on purpose: the row moves to `closed` after the
    // window, and the student must keep seeing what they were given.
    const closed = status({
      examOpen: false,
      attempt: attempt({ submittedAt: new Date(END).toISOString(), receipt: 'JEE-1-XYZ' }),
    });
    expect(phaseFor(closed, END + 1).name).toBe('submitted');
  });

  it('does not strand an unpaid student on a screen that cannot advance', () => {
    // Unpaid still sees the waiting room before it opens — the refusal comes
    // from /attempt/register, not from here — but never the dead end.
    expect(phaseFor(status({ paid: false }), LOBBY - 1).name).toBe('waiting');
    expect(phaseFor(status({ paid: false }), START + 1).name).toBe('missed');
  });
});
