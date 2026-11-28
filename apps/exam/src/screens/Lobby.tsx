import { useEffect, useMemo, useState } from 'react';
import { MCQ_MARKS, PAPER, type TestStatusResponse } from '@jee/shared';
import { countdown, formatCountdown, type ServerClock } from '../lib/clock.js';
import { checkIndexedDbWritable, checkLocalStorage } from '../lib/idb.js';
import { ensurePaperDownloaded } from '../lib/paper.js';
import { ApiError, registerAttempt, syncAttempt } from '../lib/api.js';
import { MathWarmup } from '../components/MathWarmup.js';
import { PALETTE_LEGEND } from '../components/Navigator.js';

/**
 * The lobby, which is also the instructions page.
 *
 * It exists to find problems while there is still time to fix them, to spread
 * 10,000 arrivals across 30 minutes instead of one instant, and to tell a
 * student what the next three hours will be like before the clock is running.
 *
 * Four things happen here, in this order:
 *   1. register — this is what admits the student; it closes at starts_at
 *   2. environment checks, including a real sync round trip
 *   3. the encrypted paper downloads in the background
 *   4. a countdown driven by server time
 *
 * The student leaves by pressing a button, not by the clock running out. That
 * is deliberate: the acknowledgement above the button is the one place where
 * the rules are put in front of someone who has to agree to them, and a page
 * that walked itself into the paper would make it decoration. Nothing is lost
 * by waiting — the window is fixed on the server, so a student who presses it
 * two minutes late has two minutes less, exactly as in a hall.
 */

type CheckState = 'pending' | 'ok' | 'bad';

interface Check {
  id: string;
  label: string;
  state: CheckState;
  detail?: string;
}

export interface LobbyProps {
  status: TestStatusResponse;
  clock: ServerClock;
  onReady: (attemptId: string) => void;
}

/** `maths` is the subject key on a question; `Mathematics` is what a student calls it. */
const SUBJECT_LABEL: Record<string, string> = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  maths: 'Mathematics',
};

function subjectSentence(subjects: readonly string[]): string {
  const names = subjects.map((s) => SUBJECT_LABEL[s] ?? s);
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

export function Lobby({ status, clock, onReady }: LobbyProps) {
  const [now, setNow] = useState(() => clock.now());
  const [attemptId, setAttemptId] = useState<string | null>(status.attempt?.id ?? null);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [checks, setChecks] = useState<Check[]>([
    { id: 'storage', label: 'Your browser can save your answers', state: 'pending' },
    { id: 'local', label: 'Your browser can remember your place', state: 'pending' },
    { id: 'sync', label: 'Your answers can reach our servers', state: 'pending' },
    { id: 'paper', label: 'The question paper is on this device', state: 'pending' },
  ]);

  useEffect(() => {
    const timer = setInterval(() => setNow(clock.now()), 1000);
    return () => clearInterval(timer);
  }, [clock]);

  const set = (id: string, state: CheckState, detail?: string) =>
    setChecks((current) =>
      current.map((check) => (check.id === id ? { ...check, state, detail } : check)),
    );

  // Registration runs on arrival. Everything else depends on it, because the
  // sync round trip needs an attempt to write to.
  useEffect(() => {
    let cancelled = false;

    async function run(): Promise<void> {
      let id = attemptId;
      if (!id) {
        try {
          const registered = await registerAttempt();
          if (cancelled) return;
          id = registered.attemptId;
          setAttemptId(id);
        } catch (error) {
          if (cancelled) return;
          setRegisterError(
            error instanceof ApiError
              ? error.message
              : 'We could not sign you in to the test. Check your connection and reload.',
          );
          return;
        }
      }

      const storage = await checkIndexedDbWritable();
      if (cancelled) return;
      set('storage', storage.ok ? 'ok' : 'bad', storage.detail);

      const local = checkLocalStorage();
      set('local', local.ok ? 'ok' : 'bad', local.detail);

      // A real sync, not a ping: a check that exercises a different code path
      // from the real thing is not a check. Revision 1 with no answers.
      try {
        await syncAttempt({ attemptId: id, revision: 1, answers: {} });
        if (cancelled) return;
        set('sync', 'ok');
      } catch (error) {
        if (cancelled) return;
        set('sync', 'bad', error instanceof Error ? error.message : String(error));
      }

      if (status.paperUrl) {
        try {
          await ensurePaperDownloaded(status.testId, status.paperUrl);
          if (cancelled) return;
          set('paper', 'ok');
        } catch (error) {
          if (cancelled) return;
          set('paper', 'bad', error instanceof Error ? error.message : String(error));
        }
      } else {
        set('paper', 'bad', 'The paper is not published yet. Tell an invigilator.');
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toStart = countdown(status.startsAt, now);
  const open = toStart.expired;
  const allChecksDone = checks.every((check) => check.state !== 'pending');
  const anyBad = checks.some((check) => check.state === 'bad');
  const canBegin = open && accepted && Boolean(attemptId);

  /*
   * Quoted from the test being sat rather than from the paper, which is still
   * ciphertext at this point: the key is not released until starts_at. The
   * shape comes from PAPER — the same constant the landing page quotes — and
   * the length from this test's own window, so a 90-minute mock does not tell
   * a student it is three hours long.
   */
  const minutes = useMemo(
    () => Math.max(1, Math.round((status.endsAt - status.startsAt) / 60_000)),
    [status.endsAt, status.startsAt],
  );
  const subjects = subjectSentence(PAPER.subjects);

  return (
    <main className="gi">
      {/* Fetches KaTeX's fonts now, so the first formula at minute 0 is already
          drawn in the right face. See MathWarmup. */}
      <MathWarmup />

      <article className="gi__card">
        <header className="gi__head">
          <img className="gi__logo" src="/logo.jpeg" alt="JEEsociety" width={40} height={40} />
          <h1 className="gi__title">General instructions</h1>
          <p className="gi__subtitle">{status.name}</p>
        </header>

        <div className={`gi__clock${open ? ' gi__clock--open' : ''}`} aria-live="polite">
          <span className="gi__clockLabel">
            {open ? 'The paper is open' : 'The paper opens in'}
          </span>
          {open ? null : <span className="gi__clockValue tnum">{formatCountdown(toStart)}</span>}
          <span className="gi__clockFoot">
            {open
              ? 'Tick the box below and begin. The window closes at '
                + new Date(status.endsAt).toLocaleTimeString()
                + '.'
              : new Date(status.startsAt).toLocaleString()}
          </span>
        </div>

        {registerError ? <div className="gi__alert">{registerError}</div> : null}

        <div className="gi__scroll" tabIndex={0} role="region" aria-label="Instructions">
          <p className="gi__lede">Read this before you begin.</p>

          <ol className="gi__list">
            <li>
              The clock is set on the server. The countdown at the top right shows the time you
              have left; the moment it reaches zero the paper submits itself. Closing the tab does
              not pause it.
            </li>
            <li>
              This paper has <strong>{PAPER.totalCount} questions</strong> for{' '}
              <strong>{PAPER.maxMarks} marks</strong> in <strong>{minutes} minutes</strong>.
              Multiple-choice questions carry {MCQ_MARKS.correct} for a correct answer and{' '}
              {MCQ_MARKS.wrong} for a wrong one. Numerical questions carry {MCQ_MARKS.correct} and{' '}
              {MCQ_MARKS.wrong}. Unattempted questions score {MCQ_MARKS.unattempted}.
            </li>
            <li>
              Use the subject tabs to move between {subjects} at any time. Your answers are saved
              to the server as you go, so a dropped connection or a refresh will not cost you your
              work.
            </li>
            <li>
              The question palette on the right shows the state of every question:
              <ul className="gi__legend">
                {PALETTE_LEGEND.map((item) => (
                  <li key={item.status}>
                    <span className={`pal-badge pal-badge--${item.status}`} aria-hidden="true" />
                    {item.label}
                  </li>
                ))}
              </ul>
            </li>
            <li>
              If your connection drops, keep working. Your answers are kept on this device and
              sent when it returns. If this device fails entirely, sign in on another one — your
              last saved answers will be there.
            </li>
          </ol>

          <div className="gi__checks">
            <h2 className="gi__checksTitle">Checks on this device</h2>
            <ul className="gi__checkList">
              {checks.map((check) => (
                <li
                  key={check.id}
                  className={`gi__check${
                    check.state === 'ok'
                      ? ' gi__check--ok'
                      : check.state === 'bad'
                        ? ' gi__check--bad'
                        : ''
                  }`}
                >
                  <span className="gi__checkMark" aria-hidden="true">
                    {check.state === 'ok' ? '✓' : check.state === 'bad' ? '!' : ''}
                  </span>
                  <span>
                    {check.label}
                    {check.detail ? <span className="gi__checkDetail">{check.detail}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {allChecksDone && anyBad ? (
          <div className="gi__alert gi__alert--soft">
            Something on this device did not check out. You can still sit the test, but switch to
            another browser or machine now if you can, and tell an invigilator either way.
          </div>
        ) : null}

        <div className="gi__foot">
          <label className="gi__accept">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
            />
            <span>
              I have read the instructions and I am ready to start. I understand the paper closes
              at {new Date(status.endsAt).toLocaleTimeString()} whether or not I have submitted.
            </span>
          </label>

          <button
            type="button"
            className="gi__begin"
            disabled={!canBegin}
            onClick={() => attemptId && onReady(attemptId)}
          >
            {open ? 'Begin the paper' : <span className="tnum">Opens in {formatCountdown(toStart)}</span>}
          </button>

          {open && !accepted ? (
            <p className="gi__hint">Tick the box above to begin.</p>
          ) : !open ? (
            <p className="gi__hint">
              Stay on this page. You do not need to refresh — the button turns on by itself.
            </p>
          ) : null}
        </div>
      </article>
    </main>
  );
}
