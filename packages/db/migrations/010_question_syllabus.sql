-- Where each question sits in the syllabus.
--
-- Two columns, for the report a student gets after results: "you lost 11 marks
-- in Coordination Compounds" is advice they can act on, where "you scored 42 in
-- chemistry" is not. The breakdown has to come from somewhere, and deriving it
-- from the question text is guesswork — so the chapter is recorded when the
-- question is written, by the person who knows the answer.
--
-- They are deliberately NOT in the compiled paper. `compilePaper` builds the
-- student-facing blob from an explicit column list and these are not in it, so
-- a student sitting the paper cannot see that question 14 is the Gravitation
-- one. Knowing the chapter narrows an unknown question far more than it should:
-- a guess between four options is 25%, and a guess between four options when
-- you know the chapter is a different exam. The invariant test
-- `the paper carries no syllabus metadata` holds this.
--
-- Free text rather than a lookup table. The chapter list changes with the
-- syllabus and an admin fixing a typo at 2am should not need a second table —
-- the reporting groups by exact string, and `questions_chapter_idx` plus the
-- designer's own dropdown keep that honest.

/* -------------------------------------------------------------------------- */
/* 1. The columns                                                             */
/* -------------------------------------------------------------------------- */

ALTER TABLE questions
  -- The NCERT/JEE chapter, e.g. 'Electrostatics'. Nullable: a question saved
  -- half-written is a legitimate state, and `launch` is what refuses to publish
  -- a paper whose questions have no chapter.
  ADD COLUMN IF NOT EXISTS chapter text,
  -- The specific idea inside it, e.g. 'Gauss law for a spherical shell'. Finer
  -- than the chapter so a report can say which part of it went wrong.
  ADD COLUMN IF NOT EXISTS topic text;

/* -------------------------------------------------------------------------- */
/* 2. Reporting reads                                                         */
/* -------------------------------------------------------------------------- */

-- Every report groups by (test, subject, chapter), so that is the index.
CREATE INDEX IF NOT EXISTS questions_chapter_idx
  ON questions (test_id, subject, chapter)
  WHERE chapter IS NOT NULL;

/* -------------------------------------------------------------------------- */
/* 3. Keeping them meaningful                                                 */
/* -------------------------------------------------------------------------- */

-- An empty string is not a chapter. Without this, a form that posts '' would
-- create a reporting bucket named nothing, sitting beside the real ones and
-- impossible to tell from them in a bar chart.
ALTER TABLE questions
  DROP CONSTRAINT IF EXISTS questions_chapter_not_blank;
ALTER TABLE questions
  ADD CONSTRAINT questions_chapter_not_blank
  CHECK (chapter IS NULL OR length(btrim(chapter)) > 0);

ALTER TABLE questions
  DROP CONSTRAINT IF EXISTS questions_topic_not_blank;
ALTER TABLE questions
  ADD CONSTRAINT questions_topic_not_blank
  CHECK (topic IS NULL OR length(btrim(topic)) > 0);
