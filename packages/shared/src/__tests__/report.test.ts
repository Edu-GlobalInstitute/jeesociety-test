import { describe, expect, it } from 'vitest';
import { buildReport, type ReportInput } from '../report.js';
import {
  CORE_CHAPTERS,
  coreChaptersFor,
  recoverableMarks,
  resolveCoreChapter,
  studyOrderFor,
} from '../core-chapters.js';

/**
 * The results report.
 *
 * The property everything else depends on: `scored + recoverable = maxMarks`.
 * The report tells a student what they could have scored, and the number it
 * prints has to reconcile with the scorecard printed above it — a student who
 * adds up the chapter rows and gets a different total from the headline has
 * found a bug in the one document we asked them to trust.
 */

function q(overrides: Partial<ReportInput> = {}): ReportInput {
  return {
    id: 'q1',
    subject: 'physics',
    chapter: 'Electrostatics',
    topic: 'Gauss law',
    difficulty: 'moderate',
    outcome: 'correct',
    marks: 4,
    marksCorrect: 4,
    marksWrong: -1,
    ...overrides,
  };
}

const wrong = (o: Partial<ReportInput> = {}) => q({ outcome: 'wrong', marks: -1, ...o });
const missed = (o: Partial<ReportInput> = {}) => q({ outcome: 'unattempted', marks: 0, ...o });

describe('recoverableMarks', () => {
  /** A wrong answer is worth five: the penalty stops and the four are gained. */
  it('prices a wrong answer at the full swing, not just the marks on offer', () => {
    expect(recoverableMarks('wrong', 4, -1)).toBe(5);
  });

  it('prices an unattempted question at the marks on offer', () => {
    expect(recoverableMarks('unattempted', 4, -1)).toBe(4);
  });

  it('prices a correct answer at nothing — there is nothing to recover', () => {
    expect(recoverableMarks('correct', 4, -1)).toBe(0);
  });

  it('respects a question marked differently from the paper default', () => {
    expect(recoverableMarks('wrong', 3, -2)).toBe(5);
    expect(recoverableMarks('unattempted', 3, -2)).toBe(3);
  });
});

describe('buildReport', () => {
  it('numbers questions over the whole paper, not within a subject', () => {
    const report = buildReport([
      q({ id: 'a', subject: 'physics' }),
      q({ id: 'b', subject: 'chemistry', chapter: 'Solutions' }),
      q({ id: 'c', subject: 'maths', chapter: 'Vector Algebra' }),
    ]);
    expect(report.subjects.map((s) => s.questions[0]!.number)).toEqual([1, 2, 3]);
  });

  it('orders subjects physics, chemistry, maths whatever order the rows arrive in', () => {
    const report = buildReport([
      q({ subject: 'maths', chapter: 'Vector Algebra' }),
      q({ subject: 'chemistry', chapter: 'Solutions' }),
      q({ subject: 'physics' }),
    ]);
    expect(report.subjects.map((s) => s.subject)).toEqual(['physics', 'chemistry', 'maths']);
  });

  it('omits a subject that has no questions rather than showing an empty one', () => {
    const report = buildReport([q({ subject: 'physics' })]);
    expect(report.subjects.map((s) => s.subject)).toEqual(['physics']);
  });

  /* ------------------------------------------------------------------ */

  it('adds up marks scored, and what was on offer', () => {
    const report = buildReport([q(), wrong(), missed()]);
    expect(report.scored).toBe(4 - 1 + 0);
    expect(report.maxMarks).toBe(12);
    expect(report.counts).toEqual({ correct: 1, wrong: 1, unattempted: 1 });
  });

  /** The identity the report rests on. */
  it('reconciles: scored + recoverable = maxMarks', () => {
    const review = [q(), wrong(), missed(), wrong({ chapter: 'Gravitation' }), q()];
    const report = buildReport(review);
    expect(report.scored + report.recoverable).toBe(report.maxMarks);
    expect(report.potential).toBe(report.maxMarks);
  });

  it('holds that identity per subject too', () => {
    const report = buildReport([
      q(), wrong(), missed(),
      wrong({ subject: 'chemistry', chapter: 'Solutions' }),
      q({ subject: 'chemistry', chapter: 'Solutions' }),
      missed({ subject: 'maths', chapter: 'Vector Algebra' }),
    ]);
    for (const s of report.subjects) {
      expect(s.scored + s.recoverable, s.subject).toBe(s.maxMarks);
    }
  });

  it('reports a perfect paper as nothing to recover', () => {
    const report = buildReport([q(), q(), q()]);
    expect(report.recoverable).toBe(0);
    expect(report.potential).toBe(report.scored);
  });

  /* ------------------------------------------------------------------ */

  it('groups by chapter and counts each outcome', () => {
    const report = buildReport([
      q({ chapter: 'Electrostatics' }),
      wrong({ chapter: 'Electrostatics' }),
      missed({ chapter: 'Electrostatics' }),
      wrong({ chapter: 'Gravitation' }),
    ]);
    const [physics] = report.subjects;
    const electro = physics!.chapters.find((c) => c.chapter === 'Electrostatics')!;
    expect(electro).toMatchObject({
      asked: 3, correct: 1, wrong: 1, unattempted: 1, missed: 2, recoverable: 9,
    });
  });

  /** Biggest opportunity first — that is the order to act in. */
  it('orders chapters by recoverable marks, descending', () => {
    const report = buildReport([
      wrong({ chapter: 'Gravitation' }),
      wrong({ chapter: 'Electrostatics' }),
      wrong({ chapter: 'Electrostatics' }),
    ]);
    expect(report.subjects[0]!.chapters.map((c) => c.chapter)).toEqual([
      'Electrostatics',
      'Gravitation',
    ]);
  });

  it('marks a core chapter as core and a non-core one as not', () => {
    const report = buildReport([
      wrong({ chapter: 'Electrostatics' }),
      wrong({ chapter: 'Ray Optics' }),
    ]);
    const rows = report.subjects[0]!.chapters;
    expect(rows.find((c) => c.chapter === 'Electrostatics')!.core).not.toBeNull();
    expect(rows.find((c) => c.chapter === 'Ray Optics')!.core).toBeNull();
  });

  it('separates recoverable-from-core from recoverable overall', () => {
    const report = buildReport([
      wrong({ chapter: 'Electrostatics' }),   // core, +5
      wrong({ chapter: 'Ray Optics' }),       // not core, +5
    ]);
    const [physics] = report.subjects;
    expect(physics!.recoverable).toBe(10);
    expect(physics!.recoverableFromCore).toBe(5);
  });

  it('files a question with no chapter under Unclassified rather than dropping it', () => {
    const report = buildReport([wrong({ chapter: null })]);
    const rows = report.subjects[0]!.chapters;
    expect(rows).toHaveLength(1);
    expect(rows[0]!.chapter).toBe('Unclassified');
    expect(report.recoverable).toBe(5);
  });

  /**
   * The core table is a fixed reference the student may have seen already, so
   * it keeps its published order and shows a chapter they got entirely right
   * rather than hiding it.
   */
  it('lists core chapters in published order, including fully-correct ones', () => {
    const report = buildReport([
      q({ chapter: 'Gravitation' }),
      wrong({ chapter: 'Electrostatics' }),
    ]);
    const core = report.subjects[0]!.coreChapters;
    expect(core.map((c) => c.chapter)).toEqual(coreChaptersFor('physics').map((c) => c.chapter));
    expect(core.find((c) => c.chapter === 'Gravitation')!.recoverable).toBe(0);
  });

  /**
   * The page is headed "the core chapters you can still win" and footed "all
   * seven core chapters". It used to list only the ones the paper happened to
   * ask — three of seven on a 25-question section — under both of those lines,
   * with a footer total covering all seven beside rows covering three.
   */
  it('lists all seven core chapters even when the paper asked only some', () => {
    const report = buildReport([wrong({ chapter: 'Electrostatics' })]);
    const core = report.subjects[0]!.coreChapters;
    expect(core).toHaveLength(7);
    expect(core.map((c) => c.chapter)).toEqual(coreChaptersFor('physics').map((c) => c.chapter));
  });

  it('marks a core chapter the paper never asked as asked 0, not as a zero score', () => {
    const report = buildReport([wrong({ chapter: 'Electrostatics' })]);
    const gravitation = report.subjects[0]!.coreChapters.find((c) => c.chapter === 'Gravitation')!;
    expect(gravitation).toMatchObject({ asked: 0, missed: 0, recoverable: 0, countedAs: [] });
  });

  it('carries non-null core metadata on every core row, asked or not', () => {
    const report = buildReport([wrong({ chapter: 'Electrostatics' })]);
    for (const row of report.subjects[0]!.coreChapters) {
      expect(row.core, row.chapter).not.toBeNull();
      expect(row.core.subject, row.chapter).toBe('physics');
    }
  });

  /* ------------------------------------------------- chapter name matching */

  /**
   * `questions.chapter` is free text (migration 010), so the name on the paper
   * is whoever typed it. Joining on the exact string meant a section that said
   * "Chemical Bonding" dropped that chapter out of the core analysis entirely.
   */
  it('matches a core chapter the paper spelled differently', () => {
    const report = buildReport([
      wrong({ subject: 'chemistry', chapter: 'Chemical Bonding' }),
      missed({ subject: 'chemistry', chapter: 'Some Basic Concepts of Chemistry' }),
    ]);
    const core = report.subjects[0]!.coreChapters;
    expect(core.find((c) => c.chapter === 'Chemical Bonding and Molecular Structure')).toMatchObject(
      { asked: 1, missed: 1, recoverable: 5, countedAs: ['Chemical Bonding'] },
    );
    expect(core.find((c) => c.chapter === 'Some Basic Concepts in Chemistry')).toMatchObject({
      asked: 1,
      recoverable: 4,
    });
    expect(report.subjects[0]!.recoverableFromCore).toBe(9);
  });

  it('matches a plural the published table writes singular', () => {
    const report = buildReport([wrong({ subject: 'maths', chapter: 'Sequences and Series' })]);
    const row = report.subjects[0]!.coreChapters.find((c) => c.chapter === 'Sequence and Series')!;
    expect(row.asked).toBe(1);
  });

  /** One core chapter the paper split in two: both halves count, once. */
  it('merges two paper chapters that are halves of one core chapter', () => {
    const report = buildReport([
      wrong({ subject: 'maths', chapter: 'Complex Numbers' }),
      missed({ subject: 'maths', chapter: 'Quadratic Equations' }),
    ]);
    const [maths] = report.subjects;
    const row = maths!.coreChapters.find(
      (c) => c.chapter === 'Complex Numbers and Quadratic Equations',
    )!;
    expect(row).toMatchObject({ asked: 2, missed: 2, wrong: 1, unattempted: 1, recoverable: 9 });
    expect(row.countedAs).toEqual(['Complex Numbers', 'Quadratic Equations']);
    // Counted once overall, not once per paper name.
    expect(maths!.recoverableFromCore).toBe(9);
  });

  /** The student-facing question table keeps the paper's own names. */
  it('keeps the paper chapter names separate in the per-chapter table', () => {
    const report = buildReport([
      wrong({ subject: 'maths', chapter: 'Complex Numbers' }),
      missed({ subject: 'maths', chapter: 'Quadratic Equations' }),
    ]);
    expect(report.subjects[0]!.chapters.map((c) => c.chapter).sort()).toEqual([
      'Complex Numbers',
      'Quadratic Equations',
    ]);
  });

  it('does not match a chapter that merely sounds adjacent', () => {
    const report = buildReport([wrong({ chapter: 'Electromagnetic Induction' })]);
    const row = report.subjects[0]!.chapters.find((c) => c.chapter === 'Electromagnetic Induction')!;
    expect(row.core).toBeNull();
    expect(report.subjects[0]!.recoverableFromCore).toBe(0);
  });

  /* ------------------------------------------------- the recoverable split */

  /**
   * The headline figure can exceed the paper total, which looks like a bug
   * unless the parts are shown: the split is what the report prints beside it.
   */
  it('splits recoverable marks into unanswered, wrong, and penalties refunded', () => {
    const report = buildReport([wrong(), wrong(), missed(), q()]);
    expect(report.recoverableSplit).toEqual({
      fromUnattempted: 4,
      fromWrong: 8,
      penaltiesRefunded: 2,
    });
  });

  it('has the split add up to recoverable exactly, per subject and overall', () => {
    const review = [
      wrong(), missed(), q(),
      wrong({ subject: 'chemistry', chapter: 'Solutions' }),
      missed({ subject: 'chemistry', chapter: 'Solutions' }),
      wrong({ subject: 'maths', chapter: 'Vector Algebra', marksCorrect: 3, marksWrong: -2 }),
    ];
    const report = buildReport(review);
    const sum = (s: { fromUnattempted: number; fromWrong: number; penaltiesRefunded: number }) =>
      s.fromUnattempted + s.fromWrong + s.penaltiesRefunded;
    expect(sum(report.recoverableSplit)).toBe(report.recoverable);
    for (const s of report.subjects) {
      expect(sum(s.recoverableSplit), s.subject).toBe(s.recoverable);
    }
  });

  /** An all-wrong paper: the swing is genuinely larger than the paper total. */
  it('reports a swing larger than the paper when penalties were paid', () => {
    const report = buildReport([wrong(), wrong(), wrong()]);
    expect(report.maxMarks).toBe(12);
    expect(report.scored).toBe(-3);
    expect(report.recoverable).toBe(15);
    expect(report.recoverableSplit.penaltiesRefunded).toBe(3);
    expect(report.scored + report.recoverable).toBe(report.maxMarks);
  });

  it('carries the core chapter metadata the opportunity page prints', () => {
    const report = buildReport([wrong({ chapter: 'Electrostatics' })]);
    expect(report.subjects[0]!.coreChapters[0]!.core).toMatchObject({
      questionsCounted: 15, availableMarks: 6.7, difficulty: 'Moderate', priority: 'High',
    });
  });
});

describe('the core chapter reference data', () => {
  it('has exactly seven chapters per subject, 21 in all', () => {
    expect(CORE_CHAPTERS).toHaveLength(21);
    for (const subject of ['physics', 'chemistry', 'maths'] as const) {
      expect(CORE_CHAPTERS.filter((c) => c.subject === subject), subject).toHaveLength(7);
    }
  });

  /**
   * `availableMarks` is defined as `avgPerShift * 4`, but the two columns of the
   * published table are each rounded to one decimal place from more precise
   * underlying figures — so they do not multiply exactly. 1.4 x 4 reads as 5.8,
   * not 5.6, because the true average is nearer 1.45.
   *
   * Rounding `avgPerShift` to 1 dp moves it by at most 0.05, which is 0.2 after
   * multiplying by four. That is the tolerance, and anything beyond it would be
   * a transcription error rather than rounding.
   */
  it('has availableMarks consistent with avgPerShift x 4, within rounding', () => {
    for (const c of CORE_CHAPTERS) {
      // Rounded to 2dp before comparing: 0.6 * 4 is 2.4000000000000004 in
      // binary floating point, which would fail a bare <= 0.2 by 1e-16.
      const drift = Math.round(Math.abs(c.avgPerShift * 4 - c.availableMarks) * 100) / 100;
      expect(drift, c.chapter).toBeLessThanOrEqual(0.2);
    }
  });

  it('gives each subject a complete study order, 1 to 7', () => {
    for (const subject of ['physics', 'chemistry', 'maths'] as const) {
      expect(studyOrderFor(subject).map((c) => c.studyOrder)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    }
  });

  it('names no chapter twice', () => {
    const names = CORE_CHAPTERS.map((c) => `${c.subject}/${c.chapter}`);
    expect(new Set(names).size).toBe(names.length);
  });
});

/**
 * coreChapterCoverage — that a paper's chapter name reaches the core table.
 *
 * `core-chapters.ts` has claimed in a comment since it was written that a test
 * of this name asserts every core chapter is spelled the way the paper spells
 * it. There was no such test. The demo paper spelled four of its 21 core
 * chapters differently and they vanished from the report without a word.
 */
describe('coreChapterCoverage', () => {
  it('resolves every core chapter by its own name', () => {
    for (const c of CORE_CHAPTERS) {
      expect(resolveCoreChapter(c.subject, c.chapter)?.chapter, c.chapter).toBe(c.chapter);
    }
  });

  it('is insensitive to case, spacing and punctuation', () => {
    expect(resolveCoreChapter('physics', '  electrostatics  ')?.chapter).toBe('Electrostatics');
    expect(resolveCoreChapter('chemistry', 'd and f Block Elements')?.chapter).toBe(
      'd- and f-Block Elements',
    );
    expect(resolveCoreChapter('maths', 'Three Dimensional Geometry')?.chapter).toBe(
      'Three-Dimensional Geometry',
    );
  });

  it('does not resolve a name to a core chapter of another subject', () => {
    // Thermodynamics is a chapter in both; it is core in neither.
    expect(resolveCoreChapter('physics', 'Solutions')).toBeNull();
    expect(resolveCoreChapter('chemistry', 'Gravitation')).toBeNull();
  });

  it('returns null for a chapter that is not core, and for no chapter at all', () => {
    expect(resolveCoreChapter('physics', 'Ray Optics')).toBeNull();
    expect(resolveCoreChapter('physics', null)).toBeNull();
    expect(resolveCoreChapter('physics', '')).toBeNull();
  });

  /**
   * The names the JEESociety demo paper uses. Each of these cost the student a
   * row on their report and the marks that went with it.
   */
  it('resolves the chapter names the demo paper actually used', () => {
    const cases: [Parameters<typeof resolveCoreChapter>[0], string, string][] = [
      ['physics', 'Dual Nature of Matter', 'Dual Nature of Matter and Radiation'],
      ['chemistry', 'Chemical Bonding', 'Chemical Bonding and Molecular Structure'],
      ['chemistry', 'Some Basic Concepts of Chemistry', 'Some Basic Concepts in Chemistry'],
      ['maths', 'Sequences and Series', 'Sequence and Series'],
      ['maths', 'Complex Numbers', 'Complex Numbers and Quadratic Equations'],
      ['maths', 'Quadratic Equations', 'Complex Numbers and Quadratic Equations'],
      ['maths', 'Relations and Functions', 'Sets, Relations and Functions'],
    ];
    for (const [subject, asked, expected] of cases) {
      expect(resolveCoreChapter(subject, asked)?.chapter, asked).toBe(expected);
    }
  });
});
