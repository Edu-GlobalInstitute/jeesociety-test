/**
 * The results report: turning one student's review into the analysis they read.
 *
 * Pure, and deliberately separate from the component that draws it. Everything
 * here is arithmetic over the review rows the API already returns, so it can be
 * tested exhaustively without a database, a browser or a paper — and the one
 * property that matters can be asserted directly: the recoverable marks added to
 * the marks scored must equal the marks available. A report whose numbers do not
 * reconcile with the scorecard above it is worse than no report, because the
 * student checking it is exactly the student who cares most.
 */

import {
  CORE_CHAPTERS,
  recoverableMarks,
  resolveCoreChapter,
  type CoreChapter,
} from './core-chapters.js';

export type Outcome = 'correct' | 'wrong' | 'unattempted';
export type Subject = CoreChapter['subject'];

/** The subset of a review row the report needs. */
export interface ReportInput {
  id: string;
  subject: string;
  chapter: string | null;
  topic: string | null;
  difficulty: string | null;
  outcome: Outcome;
  marks: number;
  marksCorrect: number;
  marksWrong: number;
}

export interface ReportQuestion extends ReportInput {
  /** 1-based position within the whole paper, as the student saw it. */
  number: number;
  /** What answering it correctly would have been worth: 0 if they already did. */
  recoverable: number;
}

export interface ChapterOpportunity {
  chapter: string;
  /** How many of this chapter's questions were on the paper. */
  asked: number;
  correct: number;
  wrong: number;
  unattempted: number;
  /** wrong + unattempted. */
  missed: number;
  /** Marks this student would gain by getting this chapter's questions right. */
  recoverable: number;
  /** Null when the chapter is not one of the 21 core chapters. */
  core: CoreChapter | null;
}

/**
 * One of the subject's seven core chapters, as the opportunity page prints it.
 *
 * Always seven rows per subject, whether or not the paper asked them: the page
 * is headed "the core chapters you can still win" and footed "all seven core
 * chapters", and a table that quietly listed three of them under those two
 * lines was the bug a student would find first. A chapter the paper never asked
 * is an `asked: 0` row, which the page renders as "not on this paper" rather
 * than as a zero the student might read as a score.
 */
export interface CoreChapterRow extends ChapterOpportunity {
  /** Never null on a core row — that is what makes it one. */
  core: CoreChapter;
  /**
   * The paper's own chapter names counted into this row. Usually one, and equal
   * to `chapter`; more when the paper split a core chapter ("Complex Numbers"
   * and "Quadratic Equations" are one core chapter), and none when it was not
   * asked. Printed so a student can tie the row back to the question table.
   */
  countedAs: string[];
}

/**
 * Where the recoverable marks come from.
 *
 * Needed because the headline figure can exceed the paper total and look like a
 * bug: a student who answered everything wrong is 300 marks short of the
 * maximum *and* 75 penalty marks down, so the swing to a perfect paper is 375
 * out of 300. The three parts below add up to `recoverable` exactly, and the
 * report prints them next to it so the arithmetic is visible rather than
 * surprising.
 */
export interface RecoverableSplit {
  /** Marks on offer in questions left blank. */
  fromUnattempted: number;
  /** Marks on offer in questions answered wrongly. */
  fromWrong: number;
  /** Penalty marks handed back by fixing those wrong answers. */
  penaltiesRefunded: number;
}

export interface SubjectReport {
  subject: Subject;
  questions: ReportQuestion[];
  counts: Record<Outcome, number>;
  /** Marks actually obtained in this subject. */
  scored: number;
  /** Marks that were on offer. */
  maxMarks: number;
  /** Every chapter examined in this subject, worst first. */
  chapters: ChapterOpportunity[];
  /** All seven core chapters, in published order, asked or not. */
  coreChapters: CoreChapterRow[];
  /** Recoverable across all chapters in the subject. */
  recoverable: number;
  /** Recoverable from the core chapters alone. */
  recoverableFromCore: number;
  /** How `recoverable` breaks down. */
  recoverableSplit: RecoverableSplit;
}

export interface Report {
  subjects: SubjectReport[];
  scored: number;
  maxMarks: number;
  recoverable: number;
  recoverableFromCore: number;
  /** How `recoverable` breaks down, for the headline that prints it. */
  recoverableSplit: RecoverableSplit;
  /** What the score would have been with every missed question answered. */
  potential: number;
  counts: Record<Outcome, number>;
}

const SUBJECT_ORDER: Subject[] = ['physics', 'chemistry', 'maths'];

function emptyCounts(): Record<Outcome, number> {
  return { correct: 0, wrong: 0, unattempted: 0 };
}

/**
 * Groups one subject's questions by chapter and prices what was missed.
 *
 * Chapters are ordered by recoverable marks descending — the student's own
 * biggest opportunity first, which is the order they should act in. Ties break
 * on the number missed, then alphabetically, so the order is stable rather than
 * dependent on how the rows happened to arrive.
 */
function chapterRows(questions: ReportQuestion[], subject: Subject): ChapterOpportunity[] {
  const byChapter = new Map<string, ChapterOpportunity>();

  for (const q of questions) {
    const name = q.chapter ?? 'Unclassified';
    let row = byChapter.get(name);
    if (!row) {
      row = {
        chapter: name,
        asked: 0,
        correct: 0,
        wrong: 0,
        unattempted: 0,
        missed: 0,
        recoverable: 0,
        core: resolveCoreChapter(subject, name),
      };
      byChapter.set(name, row);
    }
    row.asked += 1;
    row[q.outcome] += 1;
    if (q.outcome !== 'correct') row.missed += 1;
    row.recoverable += q.recoverable;
  }

  return [...byChapter.values()].sort(
    (a, b) =>
      b.recoverable - a.recoverable ||
      b.missed - a.missed ||
      a.chapter.localeCompare(b.chapter),
  );
}

/**
 * The subject's seven core-chapter rows, in published order.
 *
 * Built from the questions rather than by looking up `chapterRows`, because the
 * paper's chapter names and the core chapter names are not one-to-one: a paper
 * may split one core chapter across two names, in which case both sets of
 * questions belong in the single core row. Grouping by the resolved core
 * chapter is the only way those marks get counted once and counted at all.
 */
function coreChapterRows(questions: ReportQuestion[], subject: Subject): CoreChapterRow[] {
  const rows = new Map<string, CoreChapterRow>();

  for (const core of CORE_CHAPTERS.filter((c) => c.subject === subject)) {
    rows.set(core.chapter, {
      chapter: core.chapter,
      asked: 0,
      correct: 0,
      wrong: 0,
      unattempted: 0,
      missed: 0,
      recoverable: 0,
      core,
      countedAs: [],
    });
  }

  for (const q of questions) {
    const core = resolveCoreChapter(subject, q.chapter);
    if (!core) continue;
    const row = rows.get(core.chapter);
    if (!row) continue;
    row.asked += 1;
    row[q.outcome] += 1;
    if (q.outcome !== 'correct') row.missed += 1;
    row.recoverable += q.recoverable;
    const name = q.chapter ?? core.chapter;
    if (!row.countedAs.includes(name)) row.countedAs.push(name);
  }

  return [...rows.values()];
}

/** Splits a subject's recoverable marks into the three things they are made of. */
function recoverableSplit(questions: ReportQuestion[]): RecoverableSplit {
  const split: RecoverableSplit = { fromUnattempted: 0, fromWrong: 0, penaltiesRefunded: 0 };
  for (const q of questions) {
    if (q.outcome === 'unattempted') split.fromUnattempted += q.marksCorrect;
    else if (q.outcome === 'wrong') {
      split.fromWrong += q.marksCorrect;
      split.penaltiesRefunded += -q.marksWrong;
    }
  }
  return split;
}

export function buildReport(review: readonly ReportInput[]): Report {
  // Paper order, which is the order the student met them in. The API already
  // returns the review in that order; numbering here rather than trusting the
  // caller keeps "Q43" meaning the same thing on every page of the report.
  const numbered: ReportQuestion[] = review.map((q, index) => ({
    ...q,
    number: index + 1,
    recoverable: recoverableMarks(q.outcome, q.marksCorrect, q.marksWrong),
  }));

  const subjects: SubjectReport[] = [];

  for (const subject of SUBJECT_ORDER) {
    const questions = numbered.filter((q) => q.subject === subject);
    if (questions.length === 0) continue;

    const counts = emptyCounts();
    let scored = 0;
    let maxMarks = 0;
    for (const q of questions) {
      counts[q.outcome] += 1;
      scored += q.marks;
      maxMarks += q.marksCorrect;
    }

    const chapters = chapterRows(questions, subject);
    // Core rows in published order (by questionsCounted), not by this student's
    // performance: the table is a fixed reference they may have seen before.
    const coreChapters = coreChapterRows(questions, subject);

    subjects.push({
      subject,
      questions,
      counts,
      scored,
      maxMarks,
      chapters,
      coreChapters,
      recoverable: chapters.reduce((sum, c) => sum + c.recoverable, 0),
      recoverableFromCore: coreChapters.reduce((sum, c) => sum + c.recoverable, 0),
      recoverableSplit: recoverableSplit(questions),
    });
  }

  const counts = emptyCounts();
  for (const s of subjects) {
    for (const key of ['correct', 'wrong', 'unattempted'] as const) counts[key] += s.counts[key];
  }

  const scored = subjects.reduce((sum, s) => sum + s.scored, 0);
  const recoverable = subjects.reduce((sum, s) => sum + s.recoverable, 0);
  const split = subjects.reduce<RecoverableSplit>(
    (acc, s) => ({
      fromUnattempted: acc.fromUnattempted + s.recoverableSplit.fromUnattempted,
      fromWrong: acc.fromWrong + s.recoverableSplit.fromWrong,
      penaltiesRefunded: acc.penaltiesRefunded + s.recoverableSplit.penaltiesRefunded,
    }),
    { fromUnattempted: 0, fromWrong: 0, penaltiesRefunded: 0 },
  );

  return {
    subjects,
    scored,
    maxMarks: subjects.reduce((sum, s) => sum + s.maxMarks, 0),
    recoverable,
    recoverableFromCore: subjects.reduce((sum, s) => sum + s.recoverableFromCore, 0),
    recoverableSplit: split,
    // The identity this whole report rests on: what you got, plus what you left
    // on the table, is what was there to get.
    potential: scored + recoverable,
    counts,
  };
}
