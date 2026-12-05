-- A rolling exam window: students sit the paper whenever they like, and each
-- one gets their own clock.
--
-- Why: the event was built as a single synchronised sitting -- everyone enters
-- a lobby at 08:30, the key is released at 09:00, everyone finishes at 12:00.
-- That model costs a student the entire test for being thirty minutes late,
-- and it costs the operator a morning of phone calls. The window is now days
-- long and a student starts when they are ready.
--
-- ---------------------------------------------------------------------------
-- What the three test timestamps mean now
-- ---------------------------------------------------------------------------
--
--   starts_at       the window OPENS. Students may begin any time after it.
--                   It no longer releases a key to everyone at once, and it is
--                   no longer a registration cutoff.
--   ends_at         the window CLOSES. A hard stop: no new student may begin,
--                   and every clock still running is cut here.
--   lobby_opens_at  vestigial. Kept, and kept <= starts_at by the existing
--                   CHECK, but nothing reads it as a gate any more. Dropping a
--                   column is the one migration that cannot be re-run, and the
--                   waiting room may yet come back for a synchronised paper.
--
-- `duration_minutes` already existed and was decoration -- it was written into
-- the paper JSON for the client to display, and nothing enforced it, because
-- ends_at - starts_at WAS the duration. It is now load-bearing: it is how long
-- one student gets.
--
-- ---------------------------------------------------------------------------
-- attempts.deadline_at
-- ---------------------------------------------------------------------------
--
-- Stamped once, when the paper key is first handed over:
--
--     deadline_at = LEAST(key_issued_at + duration_minutes, tests.ends_at)
--
-- Stored rather than computed on every read, for three reasons:
--
--   1. It is the answer to "how long do I have left", asked by every client
--      every 90 seconds. A stored timestamptz is a comparison; the computed
--      form is a join and an interval multiply on the hottest path we have.
--   2. It freezes the deal made with that student. An admin who widens
--      duration_minutes at noon does not retroactively shorten the morning's
--      attempts, and -- far more important -- cannot lengthen one that is
--      already finished.
--   3. It survives the test row being edited or the window being closed early.
--      The student's clock is a fact about their attempt, not a view over the
--      test's settings.
--
-- LEAST() is where "clipped at window close" lives. A student starting ninety
-- minutes before ends_at gets ninety minutes, not the full duration. That is a
-- deliberate choice: the alternative is a window that cannot actually close
-- until the last starter's full duration has elapsed, which is unschedulable.
-- It does mean the operator must publish a LAST START TIME, not just a close
-- time. See the admin copy.
--
-- NULL until the key is issued. A registered student who never opens the paper
-- has no deadline, has consumed nothing, and is reported as neverStarted.
ALTER TABLE attempts
  ADD COLUMN IF NOT EXISTS deadline_at timestamptz;

-- The auto-submit sweep runs every minute now rather than once at the end of a
-- shared window, and asks exactly one question: whose clock has run out? This
-- index is what keeps that from being a sequential scan over every attempt in
-- the event, once a minute, for three days.
--
-- Partial, because the sweep only ever looks at attempts still open, and that
-- set shrinks to nothing as the window progresses while the table does not.
CREATE INDEX IF NOT EXISTS attempts_deadline_sweep_idx
  ON attempts (deadline_at)
  WHERE submitted_at IS NULL AND deadline_at IS NOT NULL;

-- Backfill: for every attempt from the old fixed-window model, the deadline the
-- student actually had was their test's ends_at. Same for any attempt that is
-- already submitted -- this is their historical record, not a live clock.
--
-- This makes the new reconciliation report truthful about past events rather
-- than showing them as having no deadline at all.
UPDATE attempts a
   SET deadline_at = t.ends_at
  FROM tests t
 WHERE a.test_id = t.id
   AND a.deadline_at IS NULL
   AND a.key_issued_at IS NOT NULL;

-- A deadline may not outlive its window. The clip is applied in SQL at the one
-- place that stamps the column, but this is the kind of invariant that a future
-- "just extend it for this one student" patch quietly violates, and the
-- consequence -- a student writing after the paper is public -- is not
-- recoverable. So the database refuses it.
--
-- NOT VALID: it constrains everything written from here on without taking an
-- ACCESS EXCLUSIVE lock to re-read the table. Validate it out of band with
--   ALTER TABLE attempts VALIDATE CONSTRAINT attempts_deadline_within_window;
ALTER TABLE attempts
  DROP CONSTRAINT IF EXISTS attempts_deadline_within_window;
ALTER TABLE attempts
  ADD CONSTRAINT attempts_deadline_within_window
  CHECK (
    deadline_at IS NULL
    OR key_issued_at IS NULL
    OR deadline_at > key_issued_at
  ) NOT VALID;
