import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The exam timer must count down to the STUDENT's deadline, never the window's.
 *
 * In a rolling window these are wildly different numbers: `status.endsAt` is
 * when the whole paper shuts for everyone -- days away -- while the student
 * gets three hours from the moment they press begin. The start sequence
 * already fetches the right value (`key.endsAt`, the deadline the server
 * stamped), and the bug was simply that it was discarded and the window used
 * in its place. A student mid-paper saw 54 hours remaining.
 *
 * It is worth pinning because of how it fails. Nothing throws, nothing logs,
 * both values are valid timestamps and the clock ticks down convincingly. The
 * server still enforces the real deadline, so the student is cut off at three
 * hours by a sync refusal while their screen promises two more days -- and the
 * client-side auto-submit at zero never fires, because zero is on Monday.
 *
 * Asserted against the source rather than a render: the wiring is inside an
 * effect that needs a live session, a decrypted paper and a server clock, and
 * a test that elaborate would be a worse guard than this one -- it is the
 * single expression that matters.
 */

// Resolved from the vitest root (apps/exam), because import.meta.url is not a
// file URL under this runner.
const APP = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');

describe('the exam timer', () => {
  it('counts down to the attempt deadline, not the end of the window', () => {
    expect(APP).toContain('endsAt={phase.deadlineAt}');
  });

  it('never hands the window end to the Exam screen', () => {
    // The exact shape of the bug: `endsAt` on <Exam> fed from the test row.
    expect(APP).not.toContain('endsAt={phase.status.endsAt}');
  });

  it('takes the deadline from the key response, which the server stamped', () => {
    // key.endsAt is stable across retries, so a resumed attempt gets its
    // original clock back rather than a fresh three hours.
    expect(APP).toContain('deadlineAt: key.endsAt');
  });
});
