import { describe, expect, it } from 'vitest';
import type { TestStatusResponse } from '@jee/shared';
import { phaseFor } from '../App.js';

/**
 * Which screen a student is on.
 *
 * This is the whole event in one function: it decides whether someone sees the
 * coming-soon lock, the instructions page, or the paper.
 *
 * The window is rolling. `startsAt` and `endsAt` are days apart and bound only
 * the period in which a student may BEGIN; the three hours each student gets
 * are counted from their own first key request and never appear here. The
 * cases below are written against that distinction, because reading `endsAt`
 * as "your deadline" is the mistake this design invites.
 *
 * The times are absolute instants from the server, and `now` is the
 * server-corrected clock — never the device's.
 */

const OPENS = Date.UTC(2026, 11, 6, 3, 30, 0); // 6 Dec 2026, 09:00 IST
const CLOSES = OPENS + 3 * 24 * 60 * 60_000; // three days later
const HOUR = 60 * 60_000;

function status(overrides: Partial<TestStatusResponse> = {}): TestStatusResponse {
  return {
    testId: 1,
    name: 'JEESociety Scholarship Test',
    startsAt: OPENS,
    endsAt: CLOSES,
    lobbyOpensAt: OPENS,
    durationMinutes: 180,
    deadlineAt: null,
    serverTime: OPENS,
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
  startedAt: null,
  submittedAt: null,
  receipt: null,
  ...over,
});

describe('phaseFor', () => {
  it('locks everyone out until the test is live, whatever the clock says', () => {
    // D-037: the gate is tests.status, not the clock. Even mid-window.
    expect(phaseFor(status({ examOpen: false }), OPENS + HOUR).name).toBe('locked');
    expect(phaseFor(status({ examOpen: false }), OPENS - 1).name).toBe('locked');
  });

  it('holds a student before the window opens', () => {
    expect(phaseFor(status(), OPENS - 1).name).toBe('closed');
  });

  it('opens the instructions page at the first instant of the window', () => {
    expect(phaseFor(status(), OPENS).name).toBe('lobby');
  });

  /**
   * The point of the whole change. Under the synchronised model each of these
   * instants was a locked door: registration closed at the start, so a student
   * who turned up thirty minutes late had lost the paper. Now every hour of
   * every day inside the window is an ordinary time to begin.
   */
  it('lets a student start at any hour inside the window', () => {
    expect(phaseFor(status(), OPENS + 30 * 60_000).name).toBe('lobby');
    expect(phaseFor(status(), OPENS + 14 * HOUR).name).toBe('lobby');
    expect(phaseFor(status(), OPENS + 2 * 24 * HOUR).name).toBe('lobby');
    expect(phaseFor(status(), CLOSES - 1).name).toBe('lobby');
  });

  it('closes the door at the window end, and not before', () => {
    expect(phaseFor(status(), CLOSES).name).toBe('closed');
    expect(phaseFor(status(), CLOSES + HOUR).name).toBe('closed');
  });

  /**
   * A student who has already opened the paper goes back to it rather than to
   * the instructions, at any hour and after any kind of interruption. The
   * server hands back the deadline it stamped the first time, so this is a
   * resume and not a restart — the thing that stops a student reading the
   * paper, closing the tab, and returning with a fresh three hours.
   */
  it('returns a student who has started straight to their paper', () => {
    const started = status({
      attempt: attempt({ startedAt: new Date(OPENS + HOUR).toISOString(), status: 'in_progress' }),
      deadlineAt: OPENS + 4 * HOUR,
    });
    expect(phaseFor(started, OPENS + HOUR).name).toBe('starting');
    expect(phaseFor(started, OPENS + 3 * HOUR).name).toBe('starting');
  });

  /**
   * Registered but never opened the paper: their clock has not started, so
   * they belong on the instructions page however long ago they registered.
   */
  it('sends a registered student who never began back to the instructions', () => {
    const registered = status({ attempt: attempt() });
    expect(phaseFor(registered, OPENS + 6 * HOUR).name).toBe('lobby');
  });

  it('shows a submitted student their receipt, even after the test closes', () => {
    const done = status({
      examOpen: false,
      attempt: attempt({
        startedAt: new Date(OPENS).toISOString(),
        submittedAt: new Date(OPENS + 3 * HOUR).toISOString(),
        receipt: 'JEE-1-ABC123',
      }),
    });
    const phase = phaseFor(done, CLOSES + 24 * HOUR);
    expect(phase.name).toBe('submitted');
    if (phase.name === 'submitted') expect(phase.receipt).toBe('JEE-1-ABC123');
  });

  it('prefers the receipt over the lock, so a closed test still shows it', () => {
    // Checked before examOpen on purpose: the row moves to `closed` after the
    // window, and the student must keep seeing what they were given.
    const closed = status({
      examOpen: false,
      attempt: attempt({
        startedAt: new Date(OPENS).toISOString(),
        submittedAt: new Date(OPENS + 3 * HOUR).toISOString(),
        receipt: 'JEE-1-XYZ',
      }),
    });
    expect(phaseFor(closed, CLOSES + 1).name).toBe('submitted');
  });

  it('shows a submitted student the receipt rather than the paper, inside the window', () => {
    // One attempt per student: having started and submitted must not route
    // back to `starting`, which would ask the server for the key again.
    const done = status({
      attempt: attempt({
        startedAt: new Date(OPENS).toISOString(),
        submittedAt: new Date(OPENS + 2 * HOUR).toISOString(),
        receipt: 'JEE-1-DONE',
      }),
    });
    expect(phaseFor(done, OPENS + 5 * HOUR).name).toBe('submitted');
  });

  it('does not strand an unpaid student on a screen that cannot advance', () => {
    // Unpaid still sees the instructions — the refusal comes from
    // /attempt/register, not from here — but never a dead end.
    expect(phaseFor(status({ paid: false }), OPENS - 1).name).toBe('closed');
    expect(phaseFor(status({ paid: false }), OPENS + HOUR).name).toBe('lobby');
  });
});
