import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CLIENT_TIMING, type Paper } from '@jee/shared';
import { countdown, formatCountdown, type ServerClock } from '../lib/clock.js';
import { SaveIndicator } from '../components/SaveIndicator.js';
import { Navigator, countStatuses } from '../components/Navigator.js';
import { QuestionView } from '../components/QuestionView.js';
import { groupBySubject } from '../lib/paper.js';
import { startSyncLoop } from '../lib/sync.js';
import { syncAttempt } from '../lib/api.js';
import type { AnswerStore } from '../lib/store.js';
import '../exam-screen.css';

/**
 * The test itself. Three hours of a student's life run through this component.
 *
 * It owns three loops: a one-second tick for the clock, the 90-second sync, and
 * the debounced IndexedDB write inside AnswerStore. Nothing here blocks on the
 * network — every interaction writes locally first and the network catches up.
 *
 * The layout is the national test-centre one: paper on the left, palette on the
 * right, section tabs above and the action bar below. It is deliberately the
 * screen the student has already sat a dozen school mocks in front of, because
 * the first ten minutes of a paper are not the moment to learn an interface.
 *
 * One departure from the centre software, and it is on purpose: an answer is
 * saved the instant it is chosen, not when "Save & next" is pressed. The button
 * is still there and still moves on — it is what a student's hand reaches for —
 * but nothing depends on it. A browser that dies between choosing an option and
 * pressing a button must not cost the student that mark.
 */

export interface ExamProps {
  paper: Paper;
  store: AnswerStore;
  clock: ServerClock;
  endsAt: number;
  /** Shown on the palette's candidate card. Falls back to "Candidate". */
  candidateName?: string | null;
  onTimeUp: () => void;
  onSubmit: () => void;
}

const SUBJECT_LABELS: Record<string, string> = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  maths: 'Mathematics',
  mathematics: 'Mathematics',
};

export function subjectLabel(subject: string): string {
  return SUBJECT_LABELS[subject.toLowerCase()] ?? subject.charAt(0).toUpperCase() + subject.slice(1);
}

/**
 * A short, stable number for the candidate card, derived from the attempt id.
 *
 * There are no roll numbers in this system — the attempt's UUID is the thing
 * that identifies a sitting — but a UUID on screen is unreadable, and a student
 * ringing up about their paper needs something they can say out loud. Four
 * digits off the id is that, and it is the same four digits every time they
 * reload.
 */
export function rollNumber(attemptId: string): string {
  let hash = 0;
  for (let i = 0; i < attemptId.length; i += 1) {
    hash = (hash * 31 + attemptId.charCodeAt(i)) >>> 0;
  }
  return String(1000 + (hash % 9000));
}

function ClockIcon() {
  return (
    <svg
      className="ex-timer__icon"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5.4l3.2 2" />
    </svg>
  );
}

function ScreenIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      aria-hidden="true"
    >
      <rect x="2.5" y="4" width="19" height="13" rx="2" />
      <path d="M8 20.5h8" strokeLinecap="round" />
    </svg>
  );
}

export function Exam({
  paper,
  store,
  clock,
  endsAt,
  candidateName,
  onTimeUp,
  onSubmit,
}: ExamProps) {
  const [state, setState] = useState(() => store.get());
  const [now, setNow] = useState(() => clock.now());
  const [currentId, setCurrentId] = useState(() => paper.questions[0]?.id ?? '');
  const [visited, setVisited] = useState<Set<string>>(
    () => new Set([paper.questions[0]?.id ?? '']),
  );
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const timeUpFired = useRef(false);
  /** Where the student was in each section, so a tab returns them to it. */
  const lastInSubject = useRef<Record<string, string>>({});

  useEffect(() => store.subscribe(setState), [store]);

  useEffect(() => {
    const timer = setInterval(() => setNow(clock.now()), 1000);
    return () => clearInterval(timer);
  }, [clock]);

  // The 90-second sync. Full state every time — never a diff, because a
  // dropped patch would corrupt server state silently and permanently.
  useEffect(() => {
    const deps = {
      getSnapshot: () => store.snapshot(),
      getSyncedRevision: () => store.get().syncedRevision,
      send: (payload: ReturnType<AnswerStore['snapshot']>) => syncAttempt(payload),
      onResult: (outcome: { status: string; revision?: number }, at: number) => {
        if (outcome.status === 'sent' && outcome.revision !== undefined) {
          store.markSynced(outcome.revision, at);
        }
      },
      now: () => Date.now(),
    };
    // `immediate` is the sync on entry, so the server knows the student has
    // started even if they then read for ten minutes without touching
    // anything. It runs through the loop rather than beside it, so it shares
    // the in-flight guard instead of racing the first tick.
    return startSyncLoop(deps, { immediate: true });
  }, [store]);

  const remaining = countdown(endsAt, now);

  useEffect(() => {
    if (remaining.expired && !timeUpFired.current) {
      timeUpFired.current = true;
      onTimeUp();
    }
  }, [remaining.expired, onTimeUp]);

  const index = useMemo(
    () => paper.questions.findIndex((question) => question.id === currentId),
    [paper.questions, currentId],
  );
  const question = paper.questions[index];
  const sections = useMemo(() => groupBySubject(paper), [paper]);

  const goTo = useCallback((questionId: string) => {
    setCurrentId(questionId);
    setVisited((current) => new Set(current).add(questionId));
    setPaletteOpen(false);
  }, []);

  useEffect(() => {
    if (question) lastInSubject.current[question.subject] = question.id;
  }, [question]);

  // Flush pending local writes if the tab is closing. Best effort: the sync
  // loop and auto-submit are what actually guarantee nothing is lost.
  useEffect(() => {
    const onHide = () => void store.flush();
    window.addEventListener('pagehide', onHide);
    window.addEventListener('beforeunload', onHide);
    return () => {
      window.removeEventListener('pagehide', onHide);
      window.removeEventListener('beforeunload', onHide);
    };
  }, [store]);

  if (!question) return null;

  const value = state.answers[question.id] ?? '';
  const marked = state.markedForReview.includes(question.id);
  const lastTenMinutes = remaining.totalMs <= 10 * 60_000;
  const counts = countStatuses({
    paper,
    answers: state.answers,
    visited,
    marked: new Set(state.markedForReview),
  });

  const next = () => {
    const following = paper.questions[index + 1];
    if (following) goTo(following.id);
  };

  const openSection = (subject: string) => {
    const remembered = lastInSubject.current[subject];
    const first = paper.questions.find((entry) => entry.subject === subject);
    const target = remembered ?? first?.id;
    if (target) goTo(target);
  };

  return (
    <div className="ex">
      <header className="ex-top">
        <span className="ex-top__badge">
          <ScreenIcon />
          NTA mock
        </span>
        <span className="ex-top__name">{paper.name}</span>
        <div className="ex-top__right">
          <span
            className={`ex-timer${lastTenMinutes ? ' ex-timer--soon' : ''}`}
            role="timer"
            aria-live="off"
            aria-label="Time remaining"
          >
            <ClockIcon />
            {formatCountdown(remaining)}
          </span>
          <button type="button" className="ex-submit" onClick={() => setConfirming(true)}>
            Submit
          </button>
        </div>
      </header>

      <div className="ex-tabs" role="tablist" aria-label="Sections">
        {sections.map(({ subject }) => (
          <button
            type="button"
            role="tab"
            key={subject}
            className="ex-tab"
            aria-selected={subject === question.subject}
            onClick={() => openSection(subject)}
          >
            {subjectLabel(subject)}
          </button>
        ))}
        <div className="ex-tabs__right">
          <SaveIndicator lastSyncedAt={state.lastSyncedAt} now={Date.now()} />
          <button
            type="button"
            className="ex-tabs__palette"
            aria-expanded={paletteOpen}
            aria-controls="question-palette"
            onClick={() => setPaletteOpen((open) => !open)}
          >
            Questions
          </button>
        </div>
      </div>

      <div className="ex-body">
        <div className="ex-paper">
          <div className="ex-paper__scroll">
            <QuestionView
              question={question}
              number={index + 1}
              total={paper.questions.length}
              value={value}
              onChange={(answer) => store.setAnswer(question.id, answer)}
            />
          </div>

          <div className="ex-foot">
            <button
              type="button"
              className="ex-btn ex-btn--review"
              aria-pressed={marked}
              onClick={() => {
                store.toggleReview(question.id);
                next();
              }}
            >
              {marked ? 'Unmark review & next' : 'Mark for review & next'}
            </button>
            <button
              type="button"
              className="ex-btn"
              onClick={() => store.clearAnswer(question.id)}
              disabled={value.length === 0}
            >
              Clear response
            </button>
            <div className="ex-foot__right">
              <button
                type="button"
                className="ex-btn"
                onClick={() => goTo(paper.questions[index - 1]!.id)}
                disabled={index === 0}
              >
                Previous
              </button>
              <button
                type="button"
                className="ex-btn ex-btn--save"
                onClick={next}
                disabled={index === paper.questions.length - 1}
              >
                Save &amp; next
              </button>
            </div>
          </div>
        </div>

        {paletteOpen ? (
          <button
            type="button"
            className="ex-palette__backdrop"
            aria-label="Close the question palette"
            onClick={() => setPaletteOpen(false)}
          />
        ) : null}

        <Navigator
          paper={paper}
          answers={state.answers}
          visited={visited}
          markedForReview={state.markedForReview}
          currentId={currentId}
          subject={question.subject}
          subjectLabel={subjectLabel(question.subject)}
          candidate={{
            name: candidateName?.trim() || 'Candidate',
            roll: rollNumber(state.attemptId),
          }}
          open={paletteOpen}
          onSelect={goTo}
        />
      </div>

      {confirming ? (
        <div
          className="ex-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-title"
        >
          <div className="ex-modal__card">
            <h2 className="ex-modal__title" id="submit-title">
              Submit your test?
            </h2>
            <p className="ex-modal__lede">
              You cannot return to the paper after this. {formatCountdown(remaining)} is left on
              the clock.
            </p>
            <div className="ex-modal__counts">
              <div className="ex-modal__count">
                <b>{counts.answered + counts['answered-review']}</b>
                <span>Answered</span>
              </div>
              <div className="ex-modal__count">
                <b>{counts['not-answered'] + counts.review}</b>
                <span>Not answered</span>
              </div>
              <div className="ex-modal__count">
                <b>{counts['not-visited']}</b>
                <span>Not visited</span>
              </div>
              <div className="ex-modal__count">
                <b>{counts.review + counts['answered-review']}</b>
                <span>Marked for review</span>
              </div>
            </div>
            <div className="ex-modal__actions">
              <button type="button" className="ex-btn" onClick={() => setConfirming(false)}>
                Back to paper
              </button>
              <button type="button" className="ex-btn ex-btn--danger" onClick={onSubmit}>
                Submit test
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export const syncIntervalMs = CLIENT_TIMING.syncIntervalMs;
