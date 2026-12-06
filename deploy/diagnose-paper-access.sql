-- Why can (or can't) students sit the paper right now?
--
-- Read-only. Paste the whole file into the Neon SQL editor and run it.
-- Nothing here changes any data; the fixes are at the bottom, commented out.
--
-- Run this FIRST whenever someone reports they cannot start the paper. The
-- application cannot help if the test row is not open or the paper was never
-- published, and every one of those cases looks identical from the browser.

/* ========================================================================== */
/* 1. Has migration 013 been applied?                                         */
/* ========================================================================== */
--
-- This is the first thing to check after deploying the rolling-window change.
-- The API selects attempts.deadline_at in its base column list, so if the
-- column is missing EVERY attempt query fails -- register, key, sync and
-- submit all 500, and the exam app shows a generic error. A student cannot
-- tell that apart from "the paper is closed".
SELECT
  EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_name = 'attempts' AND column_name = 'deadline_at'
  ) AS migration_013_applied,
  CASE
    WHEN EXISTS (
      SELECT 1 FROM information_schema.columns
       WHERE table_name = 'attempts' AND column_name = 'deadline_at'
    ) THEN 'OK: attempts.deadline_at exists'
    ELSE 'BROKEN: run `pnpm migrate` -- the API cannot read attempts at all'
  END AS verdict;

/* ========================================================================== */
/* 2. Every test row, and whether a student can sit it                        */
/* ========================================================================== */
--
-- The gate columns spell out each condition the API applies, so the failing
-- one is visible rather than inferred. All times are shown in IST, because
-- that is how the window was decided and UTC is where off-by-5:30 bugs hide.
SELECT
  id,
  name,
  status,
  requires_payment,
  duration_minutes,
  starts_at AT TIME ZONE 'Asia/Kolkata' AS window_opens_ist,
  ends_at   AT TIME ZONE 'Asia/Kolkata' AS window_closes_ist,
  now()     AT TIME ZONE 'Asia/Kolkata' AS now_ist,

  -- The gates, in the order the API checks them.
  (status = 'live')          AS gate_status_live,
  (now() >= starts_at)       AS gate_window_opened,
  (now() <  ends_at)         AS gate_window_still_open,
  (paper_url IS NOT NULL)    AS has_paper_url,
  (paper_key IS NOT NULL)    AS has_paper_key,
  (answer_key IS NOT NULL)   AS has_answer_key,

  -- The last moment a student may BEGIN and still get their full duration.
  -- Past this they are clipped at the window close, which is legitimate but
  -- must be published to students rather than discovered by them.
  (ends_at - (duration_minutes * interval '1 minute'))
    AT TIME ZONE 'Asia/Kolkata' AS last_full_duration_start_ist,

  CASE
    WHEN status <> 'live'     THEN 'BLOCKED: status is ' || status || ' -- must be live'
    WHEN now() <  starts_at   THEN 'WAITING: the window has not opened yet'
    WHEN now() >= ends_at     THEN 'CLOSED: the window has already shut'
    WHEN paper_url IS NULL    THEN 'BLOCKED: no paper_url -- the paper was never published'
    WHEN paper_key IS NULL    THEN 'BLOCKED: no paper_key -- the paper was never published'
    ELSE 'OPEN: students can sit this paper now'
  END AS verdict
FROM tests
ORDER BY starts_at DESC;

/* ========================================================================== */
/* 3. What students are actually experiencing                                 */
/* ========================================================================== */
--
-- Counts per test. `in_progress` with a deadline in the past means the sweep
-- is not running -- check that the jee-worker service is alive, since it is
-- what finalises a student whose own clock ran out.
SELECT
  t.id   AS test_id,
  t.name,
  count(*) FILTER (WHERE a.status = 'registered')                       AS registered_not_started,
  count(*) FILTER (WHERE a.status = 'in_progress')                      AS sitting_now,
  count(*) FILTER (WHERE a.status = 'in_progress'
                     AND a.deadline_at < now())                         AS overdue_not_swept,
  count(*) FILTER (WHERE a.status = 'submitted')                        AS submitted,
  count(*) FILTER (WHERE a.status = 'auto_submitted')                   AS auto_submitted,
  count(*)                                                              AS attempts_total
FROM tests t
LEFT JOIN attempts a ON a.test_id = t.id
GROUP BY t.id, t.name
ORDER BY t.id DESC;

/* ========================================================================== */
/* 4. Paid students who have not started                                      */
/* ========================================================================== */
--
-- Someone who paid and has no attempt row is the person most likely to be
-- emailing you. While the window is open this is normal (they have not sat it
-- yet); after it closes, each row here is a refund conversation.
SELECT
  t.id AS test_id,
  count(DISTINCT p.user_id) AS paid_students,
  count(DISTINCT a.user_id) AS students_who_started,
  count(DISTINCT p.user_id) - count(DISTINCT a.user_id) AS paid_but_never_opened
FROM tests t
JOIN payments p ON p.test_id = t.id AND p.status = 'paid'
LEFT JOIN attempts a ON a.test_id = t.id AND a.user_id = p.user_id
                    AND a.key_issued_at IS NOT NULL
GROUP BY t.id
ORDER BY t.id DESC;

/* ========================================================================== */
/* 5. Fixes -- READ BEFORE RUNNING. Each is commented out deliberately.       */
/* ========================================================================== */

-- 5a. Open the paper. Only if section 2 says the status is not `live`.
--     This is the switch that lets students in; nothing else does.
--
-- UPDATE tests SET status = 'live' WHERE id = <TEST_ID>;

-- 5b. Set the window. Replace both timestamps; they are IST.
--     starts_at is when students may BEGIN, ends_at is the hard stop. Every
--     clock still running is cut at ends_at, so publish a last-start time as
--     well (section 2 computes it as last_full_duration_start_ist).
--
-- UPDATE tests
--    SET starts_at = TIMESTAMP '2026-12-06 09:00:00' AT TIME ZONE 'Asia/Kolkata',
--        ends_at   = TIMESTAMP '2026-12-09 21:00:00' AT TIME ZONE 'Asia/Kolkata'
--  WHERE id = <TEST_ID>;

-- 5c. How long ONE student gets, in minutes. This is now load-bearing: it is
--     the student's clock, not a label. Changing it does NOT move the deadline
--     of anyone who has already started -- deadline_at is stamped once, which
--     is deliberate.
--
-- UPDATE tests SET duration_minutes = 180 WHERE id = <TEST_ID>;

-- 5d. Extend the window for everyone, mid-event.
--     Note what this does NOT do: it does not extend a student who has already
--     started, because their deadline_at was stamped when they opened the
--     paper. That is the intended behaviour -- it stops an edit at noon
--     silently lengthening attempts that are already finished.
--
-- UPDATE tests SET ends_at = <new timestamptz> WHERE id = <TEST_ID>;
