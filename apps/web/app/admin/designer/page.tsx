'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, adminErrorMessage } from '../../../lib/api';
import Link from 'next/link';

/**
 * The test designer: the list of tests, and the button that creates one.
 *
 * Editing a paper happens at /admin/designer/[testId], which is a separate
 * screen because it is a different job — this one is "which test", that one is
 * "what is in it".
 */

interface TestRow {
  id: number;
  name: string;
  kind: string;
  requiresPayment: boolean;
  durationMinutes: number;
  startsAt: string;
  endsAt: string;
  lobbyOpensAt: string;
  paperPublished: boolean;
  status: string;
  bank: {
    total: number;
    complete: number;
    bySubject: { subject: string; scq: number; integer: number; incomplete: number }[];
  };
}

interface Shape {
  subjects: readonly string[];
  scqPerSubject: number;
  integerPerSubject: number;
  totalCount: number;
  maxMarks: number;
}

export default function DesignerPage() {
  const [tests, setTests] = useState<TestRow[]>([]);
  const [shape, setShape] = useState<Shape | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    api<{ tests: TestRow[]; paperShape: Shape }>('/admin/tests')
      .then((next) => {
        setTests(next.tests);
        setShape(next.paperShape);
        setError(null);
      })
      .catch((caught) => setError(adminErrorMessage(caught, 'the test list')));
  }, []);

  useEffect(load, [load]);

  return (
    <main className="ap">
      <div className="ap__head">
        <div>
          <h1>Test designer</h1>
          <p className="ap__sub">
            Mock tests are free and open to every signed-in student. The scholarship test is the
            paid one.
          </p>
        </div>
        <button type="button" className="btn btn--go" onClick={() => setCreating(true)}>
          New test
        </button>
      </div>

      {error ? <p className="msg msg--bad">{error}</p> : null}

      {creating ? (
        <CreateTest
          onClose={() => setCreating(false)}
          onCreated={() => {
            setCreating(false);
            load();
          }}
        />
      ) : null}

      {tests.length === 0 ? (
        <p className="empty">No tests yet. Create one to start writing questions.</p>
      ) : (
        <div className="grid grid--2">
          {tests.map((test) => (
            <TestCard key={test.id} test={test} shape={shape} />
          ))}
        </div>
      )}
    </main>
  );
}

function TestCard({ test, shape }: { test: TestRow; shape: Shape | null }) {
  // A scholarship paper must be the full advertised shape; a mock can be any
  // size, so its progress is measured against what has been written rather
  // than against 75.
  const target = test.kind === 'scholarship' && shape ? shape.totalCount : test.bank.total;
  const ready = test.bank.complete;
  const share = target > 0 ? Math.min(100, (ready / target) * 100) : 0;

  return (
    <section className="card">
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
        <div>
          <strong style={{ fontSize: '0.98rem' }}>{test.name}</strong>
          <div className="row" style={{ gap: 6, marginTop: 4 }}>
            <span className={test.kind === 'scholarship' ? 'chip chip--warn' : 'chip chip--unpaid'}>
              {test.kind}
            </span>
            <span className={statusChip(test.status)}>{test.status}</span>
            {test.requiresPayment ? <span className="chip chip--unpaid">paid entry</span> : (
              <span className="chip chip--paid">free</span>
            )}
          </div>
        </div>
        <Link className="btn btn--sm" href={`/admin/designer/paper?testId=${test.id}`}>
          Edit paper
        </Link>
      </div>

      <dl className="dl" style={{ marginBottom: 10 }}>
        <dt>Opens</dt>
        <dd className="tnum">{new Date(test.startsAt).toLocaleString('en-IN')}</dd>
        <dt>Duration</dt>
        <dd className="tnum">{test.durationMinutes} min</dd>
        <dt>Questions</dt>
        <dd className="tnum">
          {test.bank.complete} ready
          {test.bank.total !== test.bank.complete
            ? ` · ${test.bank.total - test.bank.complete} unfinished`
            : ''}
          {target > 0 ? ` of ${target}` : ''}
        </dd>
      </dl>

      <div className="progress">
        <div
          className={share >= 100 ? 'progress__fill' : 'progress__fill progress__fill--part'}
          style={{ width: `${Math.max(1, share)}%` }}
        />
      </div>
      <p className="ap__sub" style={{ marginTop: 6 }}>
        {test.paperPublished ? 'Paper published.' : 'No paper published yet.'}
      </p>
    </section>
  );
}

function statusChip(status: string): string {
  if (status === 'live') return 'chip chip--live';
  if (status === 'scheduled') return 'chip chip--warn';
  return 'chip chip--draft';
}

/**
 * The create form.
 *
 * The timings default to something sensible — a mock opening next Sunday
 * morning and staying open for three days — so the common case is naming it
 * and pressing create.
 *
 * Three fields, and the distinction between them is the whole model: the
 * window opens, the window closes, and each student gets their own duration
 * somewhere inside it. The form shows the derived LAST START TIME, because
 * that is the number an operator must publish and the one nobody works out
 * correctly in their head.
 */
function CreateTest({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const nextSunday = (() => {
    const date = new Date();
    date.setDate(date.getDate() + ((7 - date.getDay()) % 7 || 7));
    return date.toISOString().slice(0, 10);
  })();

  const [name, setName] = useState('');
  const [kind, setKind] = useState<'mock' | 'scholarship'>('mock');
  const [day, setDay] = useState(nextSunday);
  const [startTime, setStartTime] = useState('09:00');
  /** How many days the window stays open. 0 is a single-sitting test. */
  const [openDays, setOpenDays] = useState(3);
  const [closeTime, setCloseTime] = useState('21:00');
  const [duration, setDuration] = useState(180);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /*
   * The last moment a student can begin and still get their full time. It is
   * the number an operator actually has to publish, and nobody derives it
   * correctly under pressure, so it is derived here.
   */
  const lastStartLabel = (() => {
    try {
      const close = new Date(`${day}T${closeTime}:00+05:30`);
      close.setDate(close.getDate() + openDays);
      return new Date(close.getTime() - duration * 60_000).toLocaleString('en-IN');
    } catch {
      return '—';
    }
  })();

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      // Built in IST explicitly. Without the offset these would be read as the
      // admin's local time, and a paper would open at the wrong hour for every
      // student in the country.
      const startsAt = new Date(`${day}T${startTime}:00+05:30`);
      /*
       * The window CLOSES here — it is not the end of anyone's paper. A
       * student's own three hours are `durationMinutes` from whenever they
       * begin, clipped at this instant. Writing `startsAt + duration` here, as
       * this form used to, would produce a window exactly one sitting wide and
       * silently turn the rolling test back into a synchronised one.
       */
      const closeDay = new Date(`${day}T${closeTime}:00+05:30`);
      closeDay.setDate(closeDay.getDate() + openDays);
      const endsAt = closeDay;
      /*
       * There is no lobby any more; the column survives because dropping one
       * cannot be undone. Pinned to the start so the window stays ordered and
       * nothing is waiting on it.
       */
      const lobbyOpensAt = startsAt;

      await api('/admin/tests', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          kind,
          durationMinutes: duration,
          startsAt: startsAt.toISOString(),
          endsAt: endsAt.toISOString(),
          lobbyOpensAt: lobbyOpensAt.toISOString(),
        }),
      });
      onCreated();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the test.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" style={{ marginBottom: 16 }}>
      <h2>New test</h2>
      {error ? <p className="msg msg--bad">{error}</p> : null}
      <div className="grid grid--2">
        <label className="field">
          <span>Name</span>
          <input
            className="inp"
            placeholder="JEE Main Mock 1: Full Syllabus"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Kind</span>
          <select className="sel" value={kind} onChange={(event) => setKind(event.target.value as 'mock')}>
            <option value="mock">Mock: free, every student</option>
            <option value="scholarship">Scholarship: paid entry only</option>
          </select>
        </label>
        <label className="field">
          <span>Date (IST)</span>
          <input className="inp" type="date" value={day} onChange={(event) => setDay(event.target.value)} />
        </label>
        <label className="field">
          <span>Start time (IST)</span>
          <input
            className="inp"
            type="time"
            value={startTime}
            onChange={(event) => setStartTime(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Open for (days)</span>
          <input
            className="inp tnum"
            type="number"
            min={0}
            max={30}
            value={openDays}
            onChange={(event) => setOpenDays(Number(event.target.value))}
          />
        </label>
        <label className="field">
          <span>Closes at (IST)</span>
          <input
            className="inp"
            type="time"
            value={closeTime}
            onChange={(event) => setCloseTime(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Each student gets (minutes)</span>
          <input
            className="inp tnum"
            type="number"
            min={5}
            max={600}
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
          />
        </label>
      </div>
      <p className="ap__sub">
        Students may begin any time between the start and the close, and each gets {duration}{' '}
        minutes from the moment they begin. Anyone starting within {duration} minutes of the close
        gets only the time that is left — so announce a last start time of{' '}
        <strong>{lastStartLabel}</strong>, not just the closing time. The test is created as a
        draft; nothing is visible to students until you launch it.
      </p>
      <div className="row">
        <button type="button" className="btn btn--go" disabled={busy || name.trim().length < 3} onClick={submit}>
          Create test
        </button>
        <button type="button" className="btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </section>
  );
}
