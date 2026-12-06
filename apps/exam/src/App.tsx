import { useCallback, useEffect, useRef, useState } from 'react';
import { figureUrls, type Paper, type TestStatusResponse } from '@jee/shared';
import { createClock, type ClockSample, type ServerClock } from './lib/clock.js';
import {
  ApiError,
  fetchPaperKey,
  fetchProfile,
  fetchState,
  fetchStatus,
  submitAttempt,
} from './lib/api.js';
import { AnswerStore } from './lib/store.js';
import { emptyState, loadState } from './lib/idb.js';
import { openPaper } from './lib/paper.js';
import { preloadFigures } from './lib/figures.js';
import { submitDelayMs, submitWithBackoff } from './lib/sync.js';
import { ComingSoon } from './screens/ComingSoon.js';
import { Lobby } from './screens/Lobby.js';
import { Exam } from './screens/Exam.js';
import { SubmitPending, Submitted, Submitting } from './screens/Submitting.js';

/**
 * The state machine for a student's session.
 *
 *   loading → locked → lobby → starting → exam → submitting → submitted
 *                           ↘ closed                        ↘ pending
 *
 * The transition that matters is `starting`: the client asks for the
 * decryption key, decrypts the paper it already downloaded, and renders. The
 * origin serves a ~200 byte response, not 1.5 MB. In the rolling window the
 * student triggers it by pressing a button, rather than a shared clock
 * triggering it for everyone at once.
 *
 * `waiting` and `missed` are gone with the lobby. There is no waiting room to
 * open, and arriving late is no longer a way to lose the paper — the only way
 * to be shut out now is the window itself ending, which is `closed`.
 *
 * `locked` is the phase before any of that: the test is on sale but its
 * `tests.status` is still `scheduled`, so the paper is not open to anyone. The
 * API refuses register, key and sync in that state, and this phase is what the
 * student sees instead of a 403.
 */

export type Phase =
  | { name: 'loading' }
  | { name: 'error'; message: string }
  | { name: 'signed-out' }
  | { name: 'locked'; status: TestStatusResponse }
  | { name: 'closed'; status: TestStatusResponse }
  | { name: 'lobby'; status: TestStatusResponse }
  | { name: 'starting'; status: TestStatusResponse }
  /*
   * `deadlineAt` is THIS student's own, from the key response -- not
   * `status.endsAt`, which is when the whole window shuts and is days away in
   * a rolling test. Carried on the phase because it is the one number the
   * timer counts down to, and reading the wrong one showed a student 54 hours
   * remaining on a three-hour paper.
   */
  | { name: 'exam'; status: TestStatusResponse; paper: Paper; deadlineAt: number }
  | { name: 'submitting'; attempt: number; jitterSeconds: number }
  | { name: 'submitted'; receipt: string }
  | { name: 'pending' };

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Where a student who is not signed in is sent. The public site owns auth. */
const WEB_URL = import.meta.env.VITE_WEB_URL ?? 'http://localhost:3001';

/**
 * Which phase a status response puts the student in. Shared by boot and by the
 * poll on the locked screen, so going live is picked up by a tab that has been
 * sitting open without the two paths being able to disagree.
 */
export function phaseFor(status: TestStatusResponse, now: number): Phase {
  if (status.attempt?.submittedAt && status.attempt.receipt) {
    // Checked before the lock: a student who has already sat the test must
    // keep seeing their receipt after the row moves on from `live`.
    return { name: 'submitted', receipt: status.attempt.receipt };
  }
  if (!status.examOpen) return { name: 'locked', status };

  // Before the window opens, and after it shuts, there is nothing to enter.
  // Both are the same screen with different wording; neither is a failure the
  // student can do anything about, so neither pretends to be recoverable.
  if (now < status.startsAt || now >= status.endsAt) return { name: 'closed', status };

  /*
   * Inside the window. A student who has already started goes straight back to
   * their paper — `starting` re-requests the key, and the server hands back the
   * SAME deadline it stamped the first time, so a refresh, a crash or a second
   * device resumes the original clock rather than restarting it.
   *
   * Everyone else gets the instructions page, where their clock is not yet
   * running. This is the whole difference from the synchronised model: the
   * decision to start belongs to the student, and arriving at any hour of any
   * day inside the window is a normal thing to do rather than an error.
   */
  if (status.attempt?.startedAt) return { name: 'starting', status };
  return { name: 'lobby', status };
}

async function sampleClock(): Promise<ServerClock> {
  const samples: ClockSample[] = [];
  for (let i = 0; i < 3; i += 1) {
    const requestedAt = Date.now();
    const status = await fetchStatus();
    samples.push({ serverTime: status.serverTime, requestedAt, receivedAt: Date.now() });
  }
  return createClock(samples);
}

export function App() {
  const [phase, setPhase] = useState<Phase>({ name: 'loading' });
  const [clock, setClock] = useState<ServerClock | null>(null);
  const [candidateName, setCandidateName] = useState<string | null>(null);
  const storeRef = useRef<AnswerStore | null>(null);
  const paperRef = useRef<Paper | null>(null);
  const submittingRef = useRef(false);

  /* -------------------------------------------------------------- boot -- */
  useEffect(() => {
    let cancelled = false;

    async function boot(): Promise<void> {
      try {
        const serverClock = await sampleClock();
        const status = await fetchStatus();
        if (cancelled) return;
        setClock(serverClock);
        setPhase(phaseFor(status, serverClock.now()));

        // Beside the boot, not inside it: the candidate card is nicer with a
        // real name on it and entirely fine without one.
        void fetchProfile()
          .then((profile) => {
            if (!cancelled) setCandidateName(profile.name);
          })
          .catch(() => {
            // The card says "Candidate". Nothing else in the test needs this.
          });
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          // Not signed in. Students reach this URL during the weeks before the
          // paper opens, and an error screen would read as a fault in the test
          // rather than as "you are not signed in yet".
          setPhase({ name: 'signed-out' });
          return;
        }
        setPhase({
          name: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'We could not reach the test server. Check your connection and reload.',
        });
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  /* ------------------------------------------------ locked → waiting --- */
  /**
   * A student may leave this tab open for weeks, so the locked screen re-reads
   * its status every minute rather than waiting for a reload. The cost is one
   * ~300 byte request per minute per idle tab, and this is the period when
   * there is no other traffic at all.
   */
  useEffect(() => {
    if (phase.name !== 'locked' || !clock) return;
    const timer = setInterval(() => {
      void fetchStatus()
        .then((next) => {
          if (next.examOpen) setPhase(phaseFor(next, clock.now()));
        })
        .catch(() => {
          // Nothing to tell the student: the screen they are on is correct
          // either way, and it will ask again in a minute.
        });
    }, 60_000);
    return () => clearInterval(timer);
  }, [phase.name, clock]);

  /* -------------------------------------------------- closed → lobby --- */
  useEffect(() => {
    if (phase.name !== 'closed' || !clock) return;
    // Only one of the two `closed` cases can resolve itself: a tab left open
    // overnight on a window that has not opened yet. The other — a window that
    // has ended — is terminal, and a timer that kept hoping would be a lie.
    const timer = setInterval(() => {
      const now = clock.now();
      if (now >= phase.status.startsAt && now < phase.status.endsAt) {
        setPhase({ name: 'lobby', status: phase.status });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, clock]);

  /* ------------------------------------------------------ the start ----- */
  useEffect(() => {
    if (phase.name !== 'starting' || !clock) return;
    let cancelled = false;

    async function start(): Promise<void> {
      if (phase.name !== 'starting') return;
      try {
        const key = await fetchPaperKey();
        if (cancelled) return;

        const paper = await openPaper(phase.status.testId, phase.status.paperUrl!, key.key);
        if (cancelled) return;
        paperRef.current = paper;

        // Warm every figure now, at minute 0, while the student is still
        // reading question 1. The paper is encrypted until this moment, so the
        // lobby could not have done it: the figure URLs are inside the
        // ciphertext. Fire-and-forget — a figure that fails here is fetched
        // again by its <img> when the student reaches it, and a network that is
        // down at minute 150 is exactly what this is trying to get ahead of.
        void preloadFigures(figureUrls(paper.questions));

        // Local state wins over the server's: it is always at least as fresh.
        // The server copy is only used when this device has none, which means
        // the student is on a replacement machine.
        const local = await loadState(key.attemptId);
        if (local) {
          storeRef.current = new AnswerStore(local);
        } else {
          const store = new AnswerStore(emptyState(key.attemptId));
          try {
            const server = await fetchState();
            if (server.revision > 0) {
              store.adoptServerState({
                answers: server.answers,
                revision: server.revision,
              });
            }
          } catch {
            // No server state either. A fresh start is the correct outcome.
          }
          storeRef.current = store;
        }

        // key.endsAt is the deadline the server stamped when it issued the
        // key, and it is stable across retries -- a resumed attempt gets the
        // original clock back, never a fresh one.
        setPhase({ name: 'exam', status: phase.status, paper, deadlineAt: key.endsAt });
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.code === 'not_started') {
          // The client's clock ran ahead. Wait a second and ask again.
          await sleep(1_000);
          if (!cancelled) setPhase({ ...phase });
          return;
        }
        setPhase({
          name: 'error',
          message:
            error instanceof ApiError
              ? error.message
              : 'We could not open the paper. Reload this page. Your answers are safe.',
        });
      }
    }

    void start();
    return () => {
      cancelled = true;
    };
  }, [phase, clock]);

  /* ---------------------------------------------------------- submit ---- */
  const runSubmit = useCallback(async () => {
    const store = storeRef.current;
    const paper = paperRef.current;
    if (!store || !paper || submittingRef.current) return;
    submittingRef.current = true;

    // Jitter: 10,000 clients submitting at the instant the timer hits zero
    // would be one spike. Spread across 45 seconds it is ordinary traffic.
    const delay = submitDelayMs();
    setPhase({ name: 'submitting', attempt: 1, jitterSeconds: Math.ceil(delay / 1000) });

    /*
     * Everything from here is wrapped, and the guard is released in `finally`.
     *
     * submitWithBackoff swallows its own failures and returns null, so the
     * request path was already safe. `store.flush()` was not: it writes to
     * IndexedDB, which can reject at minute 180 for reasons the lobby's storage
     * check cannot predict — quota pressure, eviction, a locked-down machine.
     * A rejection there used to escape through `void runSubmit()` as an
     * unhandled rejection, leaving the student on "Submitting…" with
     * submittingRef still true, so neither the button nor the timer could fire
     * again. The answers were safe the whole time; the screen said nothing.
     *
     * A failed flush is not a reason to refuse to submit, either. It only means
     * the on-disk copy is behind; what gets sent is `store.snapshot()`, which
     * reads from memory and is current either way. So the flush failure is
     * swallowed and the submit goes ahead — pinned by the store test
     * `still reports the current snapshot after a failed write`.
     */
    try {
      try {
        await store.flush();
      } catch {
        // Local persistence only. The snapshot below comes from memory.
      }
      await sleep(delay);

      const result = await submitWithBackoff({
        send: async () => {
          const snapshot = store.snapshot();
          const response = await submitAttempt(snapshot);
          return { receipt: response.receipt, alreadySubmitted: response.alreadySubmitted };
        },
        onAttempt: (attempt) =>
          setPhase({ name: 'submitting', attempt, jitterSeconds: Math.ceil(delay / 1000) }),
        sleep,
      });

      if (result) {
        store.markSubmitted(result.receipt, Date.now());
        setPhase({ name: 'submitted', receipt: result.receipt });
      } else {
        // Every attempt failed. This is genuinely fine: auto-submit finalises the
        // attempt from the last sync, so the student has lost nothing.
        setPhase({ name: 'pending' });
      }
    } catch {
      // Anything still unaccounted for lands on the same screen as a failed
      // submit, because it has the same remedy and the same reassurance:
      // auto-submit finalises the attempt from the last sync.
      setPhase({ name: 'pending' });
    } finally {
      // Released so a student whose submit did not complete can press it again.
      submittingRef.current = false;
    }
  }, []);

  /* ---------------------------------------------------------- render ---- */
  switch (phase.name) {
    case 'loading':
      return (
        <main className="page">
          <p className="muted">Loading your test…</p>
        </main>
      );

    case 'signed-out':
      return (
        <main className="page">
          <img className="page__logo" src="/logo.jpeg" alt="JEEsociety" width={44} height={44} />
          <h1 className="page__title">Sign in to reach your test</h1>
          <p className="page__lede">
            This is the page you sit the paper on. Sign in with the email you registered with,
            and come back here on the day.
          </p>
          <a className="btn btn--primary" href={`${WEB_URL}/register`}>
            Sign in on the main site
          </a>
        </main>
      );

    case 'error':
      return (
        <main className="page">
          <h1 className="page__title">We could not load your test</h1>
          <div className="notice">{phase.message}</div>
          <button type="button" className="btn btn--primary" onClick={() => location.reload()}>
            Try again
          </button>
        </main>
      );

    case 'locked':
      return <ComingSoon status={phase.status} />;

    case 'closed': {
      const before = clock !== null && clock.now() < phase.status.startsAt;
      const sat = Boolean(phase.status.attempt?.submittedAt);
      return (
        <main className="page">
          <h1 className="page__title">{phase.status.name}</h1>
          <div className="notice">
            {before
              ? `This test opens on ${new Date(phase.status.startsAt).toLocaleString()}.`
              : sat
                ? 'This test has closed. Your paper was submitted and is with us.'
                : 'This test has closed.'}
          </div>
          <p className="page__lede">
            {before
              ? 'You can sit it at any time you like between then and '
                + `${new Date(phase.status.endsAt).toLocaleString()}. `
                + 'Come back whenever suits you — there is no fixed start time and no queue.'
              : sat
                ? 'Nothing more is needed from you. Results are announced to everyone at once.'
                : 'The window for this paper has passed, and our records show no attempt for '
                  + 'your account.'}
          </p>
          {!before && !sat ? (
            <p className="page__lede">
              If you believe this is wrong — you sat the paper, or you paid and could not get in
              — write to us with the email address you registered with, and we will look at what
              the server recorded.
            </p>
          ) : null}
          <a className="btn btn--primary" href={`${WEB_URL}/register`}>
            Back to your registration
          </a>
        </main>
      );
    }

    case 'lobby':
      return (
        <Lobby
          status={phase.status}
          clock={clock!}
          onReady={() => setPhase({ name: 'starting', status: phase.status })}
        />
      );

    case 'starting':
      return (
        <main className="page">
          <h1 className="page__title">Opening your paper</h1>
          <p className="page__lede">This takes a moment. Do not reload.</p>
        </main>
      );

    case 'exam':
      return (
        <Exam
          paper={phase.paper}
          store={storeRef.current!}
          clock={clock!}
          endsAt={phase.deadlineAt}
          candidateName={candidateName}
          onTimeUp={() => void runSubmit()}
          onSubmit={() => void runSubmit()}
        />
      );

    case 'submitting':
      return <Submitting attemptNumber={phase.attempt} jitterSeconds={phase.jitterSeconds} />;

    case 'submitted':
      return (
        <Submitted
          receipt={phase.receipt}
          answered={storeRef.current?.answeredCount() ?? 0}
          total={paperRef.current?.questions.length ?? 75}
        />
      );

    case 'pending':
      return (
        <SubmitPending
          answered={storeRef.current?.answeredCount() ?? 0}
          total={paperRef.current?.questions.length ?? 75}
        />
      );
  }
}
