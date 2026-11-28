-- How hard each question was.
--
-- The third axis of the results report, beside chapter and topic (migration
-- 010). A student who got four questions wrong wants to know whether they were
-- the four hardest on the paper or four they should have had, and only the
-- person who wrote the question can say which.
--
-- Constrained rather than free text, unlike chapter and topic: there are three
-- values and the report groups and colours by them, so a typo would silently
-- create a fourth bucket that renders as an empty column. Chapters change with
-- the syllabus; difficulty labels do not.
--
-- Like chapter and topic, this is NOT in the compiled paper. Telling a student
-- mid-exam that question 14 is the tough one changes how long they spend on it,
-- which is information the rest of the cohort does not have. The invariant test
-- `never puts the chapter, topic or difficulty into the paper` holds that.

ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS difficulty text;

ALTER TABLE questions
  DROP CONSTRAINT IF EXISTS questions_difficulty_known;
ALTER TABLE questions
  ADD CONSTRAINT questions_difficulty_known
  CHECK (difficulty IS NULL OR difficulty IN ('easy', 'moderate', 'tough'));

-- The report reads every question of a test at once and groups by subject, so
-- the existing questions_test_order_idx already serves it; no index here.
