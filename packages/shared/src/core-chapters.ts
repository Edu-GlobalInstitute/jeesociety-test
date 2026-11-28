/**
 * The 21 core chapters — seven per subject, out of the syllabus's 54 units.
 *
 * This is JEESociety's own analysis of which chapters repay study first, and it
 * is what the second page of each subject's report is built against: the student
 * sees which of these they dropped marks in, and what those marks are worth.
 *
 * `questionsCounted` is how many questions these chapters produced across the
 * shifts analysed; `avgPerShift` is that figure per shift; `availableMarks` is
 * `avgPerShift * 4`, the marks on offer before any question of whether a
 * particular student can solve them. The three are kept as given rather than
 * recomputed, because they come from a published table that students may have
 * already seen — a report that quietly disagreed with the marketing material by
 * a decimal point would be the thing they noticed.
 *
 * `chapter` must match `questions.chapter` exactly: the report joins on the
 * string, and `coreChapterCoverage` in the tests asserts that every chapter
 * here is spelled the way the paper spells it.
 */

export type ChapterDifficulty = 'Easy' | 'Moderate';
export type ChapterPriority = 'High' | 'Medium';

export interface CoreChapter {
  subject: 'physics' | 'chemistry' | 'maths';
  /** Exactly as stored in questions.chapter. */
  chapter: string;
  questionsCounted: number;
  avgPerShift: number;
  availableMarks: number;
  difficulty: ChapterDifficulty;
  priority: ChapterPriority;
  /** 1-based position in the recommended study order for that subject. */
  studyOrder: number;
}

/**
 * Ordered by `questionsCounted` within each subject, which is how the published
 * table reads. The study order is deliberately different — shortest and most
 * certain first — and is carried separately in `studyOrder`.
 */
export const CORE_CHAPTERS: readonly CoreChapter[] = [
  // ---------------------------------------------------------------- physics
  { subject: 'physics', chapter: 'Electrostatics', questionsCounted: 15, avgPerShift: 1.7, availableMarks: 6.7, difficulty: 'Moderate', priority: 'High', studyOrder: 7 },
  { subject: 'physics', chapter: 'Units and Measurements', questionsCounted: 13, avgPerShift: 1.4, availableMarks: 5.8, difficulty: 'Easy', priority: 'High', studyOrder: 1 },
  { subject: 'physics', chapter: 'Atoms and Nuclei', questionsCounted: 11, avgPerShift: 1.2, availableMarks: 4.9, difficulty: 'Easy', priority: 'High', studyOrder: 4 },
  { subject: 'physics', chapter: 'Current Electricity', questionsCounted: 9, avgPerShift: 1.0, availableMarks: 4.0, difficulty: 'Moderate', priority: 'High', studyOrder: 6 },
  { subject: 'physics', chapter: 'Dual Nature of Matter and Radiation', questionsCounted: 8, avgPerShift: 0.9, availableMarks: 3.6, difficulty: 'Easy', priority: 'Medium', studyOrder: 3 },
  { subject: 'physics', chapter: 'Electromagnetic Waves', questionsCounted: 8, avgPerShift: 0.9, availableMarks: 3.6, difficulty: 'Easy', priority: 'Medium', studyOrder: 5 },
  { subject: 'physics', chapter: 'Gravitation', questionsCounted: 5, avgPerShift: 0.6, availableMarks: 2.2, difficulty: 'Easy', priority: 'Medium', studyOrder: 2 },

  // -------------------------------------------------------------- chemistry
  { subject: 'chemistry', chapter: 'Coordination Compounds', questionsCounted: 40, avgPerShift: 2.1, availableMarks: 8.4, difficulty: 'Moderate', priority: 'High', studyOrder: 5 },
  { subject: 'chemistry', chapter: 'Chemical Kinetics', questionsCounted: 26, avgPerShift: 1.4, availableMarks: 5.5, difficulty: 'Easy', priority: 'High', studyOrder: 6 },
  { subject: 'chemistry', chapter: 'Solutions', questionsCounted: 24, avgPerShift: 1.3, availableMarks: 5.1, difficulty: 'Easy', priority: 'High', studyOrder: 7 },
  { subject: 'chemistry', chapter: 'Chemical Bonding and Molecular Structure', questionsCounted: 24, avgPerShift: 1.3, availableMarks: 5.1, difficulty: 'Moderate', priority: 'High', studyOrder: 3 },
  { subject: 'chemistry', chapter: 'Some Basic Concepts in Chemistry', questionsCounted: 23, avgPerShift: 1.2, availableMarks: 4.8, difficulty: 'Easy', priority: 'High', studyOrder: 1 },
  { subject: 'chemistry', chapter: 'd- and f-Block Elements', questionsCounted: 22, avgPerShift: 1.2, availableMarks: 4.6, difficulty: 'Easy', priority: 'High', studyOrder: 4 },
  { subject: 'chemistry', chapter: 'Classification of Elements and Periodicity', questionsCounted: 19, avgPerShift: 1.0, availableMarks: 4.0, difficulty: 'Easy', priority: 'Medium', studyOrder: 2 },

  // ------------------------------------------------------------ mathematics
  { subject: 'maths', chapter: 'Complex Numbers and Quadratic Equations', questionsCounted: 20, avgPerShift: 2.2, availableMarks: 8.9, difficulty: 'Moderate', priority: 'High', studyOrder: 7 },
  { subject: 'maths', chapter: 'Matrices and Determinants', questionsCounted: 17, avgPerShift: 1.9, availableMarks: 7.6, difficulty: 'Easy', priority: 'High', studyOrder: 1 },
  { subject: 'maths', chapter: 'Three-Dimensional Geometry', questionsCounted: 17, avgPerShift: 1.9, availableMarks: 7.6, difficulty: 'Easy', priority: 'High', studyOrder: 3 },
  { subject: 'maths', chapter: 'Sequence and Series', questionsCounted: 15, avgPerShift: 1.7, availableMarks: 6.7, difficulty: 'Easy', priority: 'High', studyOrder: 5 },
  { subject: 'maths', chapter: 'Sets, Relations and Functions', questionsCounted: 13, avgPerShift: 1.4, availableMarks: 5.8, difficulty: 'Easy', priority: 'High', studyOrder: 4 },
  { subject: 'maths', chapter: 'Vector Algebra', questionsCounted: 10, avgPerShift: 1.1, availableMarks: 4.4, difficulty: 'Easy', priority: 'High', studyOrder: 2 },
  { subject: 'maths', chapter: 'Binomial Theorem', questionsCounted: 8, avgPerShift: 0.9, availableMarks: 3.6, difficulty: 'Easy', priority: 'Medium', studyOrder: 6 },
];

/** Totals as published, for the footer of each subject's opportunity page. */
export const CORE_CHAPTER_TOTALS: Record<
  CoreChapter['subject'],
  { questionsCounted: number; avgPerShift: number; availableMarks: number; shareOfSection: string }
> = {
  physics: { questionsCounted: 69, avgPerShift: 7.7, availableMarks: 30.7, shareOfSection: '31% of the section' },
  chemistry: { questionsCounted: 178, avgPerShift: 9.4, availableMarks: 37.5, shareOfSection: '38% of the section' },
  maths: { questionsCounted: 100, avgPerShift: 11.1, availableMarks: 44.4, shareOfSection: '44% of the section' },
};

export const CORE_CHAPTERS_OVERALL = {
  avgPerShift: 28.1,
  availableMarks: 113,
  shareOfPaper: '~37% of the paper',
} as const;

export function coreChaptersFor(subject: CoreChapter['subject']): CoreChapter[] {
  return CORE_CHAPTERS.filter((c) => c.subject === subject);
}

/** The recommended study order — shortest and most certain first. */
export function studyOrderFor(subject: CoreChapter['subject']): CoreChapter[] {
  return coreChaptersFor(subject).slice().sort((a, b) => a.studyOrder - b.studyOrder);
}

/* -------------------------------------------------------------------------- */
/* Recoverable marks                                                           */
/* -------------------------------------------------------------------------- */

/**
 * What one missed question was worth.
 *
 * A wrong answer is worth **five**, not four: the student both stops losing the
 * penalty mark and gains the four. An unattempted one is worth four, because
 * nothing was lost by leaving it. Getting this wrong by using a flat four
 * understates a wrong answer, and a student who checks the arithmetic against
 * their own scorecard would find it does not reconcile — so the true swing is
 * used and the totals add up exactly to the score they could have had.
 */
export function recoverableMarks(
  outcome: 'correct' | 'wrong' | 'unattempted',
  marksCorrect = 4,
  marksWrong = -1,
): number {
  if (outcome === 'correct') return 0;
  if (outcome === 'wrong') return marksCorrect - marksWrong;
  return marksCorrect;
}

/* -------------------------------------------------------------------------- */
/* Matching a paper's chapter name to a core chapter                           */
/* -------------------------------------------------------------------------- */

/**
 * Chapter is free text on `questions` (see migration 010), so the name a paper
 * uses is whoever typed it. The report used to join on the exact string, which
 * meant a paper that said "Chemical Bonding" where this table says "Chemical
 * Bonding and Molecular Structure" simply dropped out of the core analysis —
 * silently, and in the student's favour-looking direction: fewer rows, a
 * smaller recoverable figure, and a footer still claiming all seven.
 *
 * Two mechanisms, in order:
 *
 *  1. `normalise` — case, punctuation, the stopwords `of/in/and/the/&`, and a
 *     trailing plural `s` on each word. That is enough for "Some Basic Concepts
 *     *of* Chemistry" and "Sequence*s* and Series", which are the same chapter
 *     typed by two people.
 *
 *  2. `CORE_CHAPTER_ALIASES` — names that are a genuine subset or split of a
 *     core chapter rather than a respelling, which no normaliser can infer.
 *     "Complex Numbers" and "Quadratic Equations" are each half of one core
 *     chapter; "Dual Nature of Matter" is the same chapter with its tail cut
 *     off. These have to be stated.
 *
 * An alias is only ever added for a name that means the *same syllabus unit*.
 * Mapping a merely adjacent chapter in would inflate the student's recoverable
 * marks, which is the one number this document must not overstate.
 */
const CORE_CHAPTER_ALIASES: readonly { subject: CoreChapter['subject']; alias: string; chapter: string }[] = [
  // ---------------------------------------------------------------- physics
  { subject: 'physics', alias: 'Dual Nature of Matter', chapter: 'Dual Nature of Matter and Radiation' },
  { subject: 'physics', alias: 'Dual Nature of Radiation and Matter', chapter: 'Dual Nature of Matter and Radiation' },
  { subject: 'physics', alias: 'Units and Dimensions', chapter: 'Units and Measurements' },
  { subject: 'physics', alias: 'Physical World and Measurement', chapter: 'Units and Measurements' },
  { subject: 'physics', alias: 'Nuclei', chapter: 'Atoms and Nuclei' },
  { subject: 'physics', alias: 'Atoms', chapter: 'Atoms and Nuclei' },
  { subject: 'physics', alias: 'EM Waves', chapter: 'Electromagnetic Waves' },

  // -------------------------------------------------------------- chemistry
  { subject: 'chemistry', alias: 'Chemical Bonding', chapter: 'Chemical Bonding and Molecular Structure' },
  { subject: 'chemistry', alias: 'Molecular Structure', chapter: 'Chemical Bonding and Molecular Structure' },
  { subject: 'chemistry', alias: 'Periodic Table', chapter: 'Classification of Elements and Periodicity' },
  { subject: 'chemistry', alias: 'Periodicity', chapter: 'Classification of Elements and Periodicity' },
  { subject: 'chemistry', alias: 'Classification of Elements and Periodicity in Properties', chapter: 'Classification of Elements and Periodicity' },
  { subject: 'chemistry', alias: 'd-Block Elements', chapter: 'd- and f-Block Elements' },
  { subject: 'chemistry', alias: 'f-Block Elements', chapter: 'd- and f-Block Elements' },
  { subject: 'chemistry', alias: 'd and f Block Elements', chapter: 'd- and f-Block Elements' },
  { subject: 'chemistry', alias: 'Mole Concept', chapter: 'Some Basic Concepts in Chemistry' },

  // ------------------------------------------------------------ mathematics
  { subject: 'maths', alias: 'Complex Numbers', chapter: 'Complex Numbers and Quadratic Equations' },
  { subject: 'maths', alias: 'Quadratic Equations', chapter: 'Complex Numbers and Quadratic Equations' },
  { subject: 'maths', alias: 'Relations and Functions', chapter: 'Sets, Relations and Functions' },
  { subject: 'maths', alias: 'Sets', chapter: 'Sets, Relations and Functions' },
  { subject: 'maths', alias: 'Functions', chapter: 'Sets, Relations and Functions' },
  { subject: 'maths', alias: '3D Geometry', chapter: 'Three-Dimensional Geometry' },
  { subject: 'maths', alias: 'Three Dimensional Geometry', chapter: 'Three-Dimensional Geometry' },
  { subject: 'maths', alias: 'Determinants', chapter: 'Matrices and Determinants' },
  { subject: 'maths', alias: 'Matrices', chapter: 'Matrices and Determinants' },
  { subject: 'maths', alias: 'Vectors', chapter: 'Vector Algebra' },
  { subject: 'maths', alias: 'Arithmetic and Geometric Progressions', chapter: 'Sequence and Series' },
  { subject: 'maths', alias: 'Progressions', chapter: 'Sequence and Series' },
];

/**
 * Case, punctuation, stopwords and trailing plurals removed.
 *
 * `-` becomes a space before punctuation is stripped, so "d- and f-Block" and
 * "d and f Block" land on the same key rather than "dandfblock" vs "d and f block".
 */
function normalise(name: string): string {
  return name
    .toLowerCase()
    .replace(/[-–—/]/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((word) => word.length > 0 && !['of', 'in', 'and', 'the', 'a'].includes(word))
    // Singular/plural is never a different chapter: "Sequences" is "Sequence".
    .map((word) => (word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word))
    .join(' ');
}

/** subject → normalised name → core chapter. Built once, at module load. */
const CORE_CHAPTER_INDEX: ReadonlyMap<string, CoreChapter> = (() => {
  const index = new Map<string, CoreChapter>();
  const key = (subject: string, name: string) => `${subject}/${normalise(name)}`;

  for (const chapter of CORE_CHAPTERS) index.set(key(chapter.subject, chapter.chapter), chapter);

  for (const { subject, alias, chapter } of CORE_CHAPTER_ALIASES) {
    const target = CORE_CHAPTERS.find((c) => c.subject === subject && c.chapter === chapter);
    // A typo in the alias table would otherwise be a silent no-op, which is the
    // same failure this whole function exists to stop.
    if (!target) throw new Error(`Core chapter alias "${alias}" points at unknown chapter "${subject}/${chapter}"`);
    const aliasKey = key(subject, alias);
    const existing = index.get(aliasKey);
    if (existing && existing.chapter !== chapter) {
      throw new Error(`Core chapter alias "${alias}" is ambiguous: ${existing.chapter} vs ${chapter}`);
    }
    index.set(aliasKey, target);
  }

  return index;
})();

/**
 * The core chapter a paper's chapter name refers to, or null if it is not one
 * of the 21 — which is the normal case for most of a 25-question section.
 */
export function resolveCoreChapter(
  subject: CoreChapter['subject'],
  chapter: string | null,
): CoreChapter | null {
  if (!chapter) return null;
  return CORE_CHAPTER_INDEX.get(`${subject}/${normalise(chapter)}`) ?? null;
}
