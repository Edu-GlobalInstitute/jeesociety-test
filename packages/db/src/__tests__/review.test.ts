import { describe, expect, it } from 'vitest';
import { MCQ_MARKS, scoreMcq, type AnswerKey, type AnswerMap } from '@jee/shared';
import { buildReview } from '../queries/results.js';

/**
 * The per-question review a student reads after results.
 *
 * The property that matters is agreement: a question shown as wrong here must
 * be the same question the scorer counted as wrong, and the marks beside it
 * must sum to the total on the card above. A review that contradicts the score
 * is worse than no review — it is an argument a student will win.
 *
 * Pure, like the scoring tests next to it: no database, so every case is cheap
 * and the rules can be stated exhaustively.
 */

type Row = Parameters<typeof buildReview>[0][number];

function row(overrides: Partial<Row> = {}): Row {
  return {
    question_ref: 'q1',
    subject: 'physics',
    kind: 'scq',
    body: 'A body starts from rest.',
    image_url: null,
    options: [
      { key: 'A', body: '10 m' },
      { key: 'B', body: '25 m' },
    ],
    correct_answer: 'B',
    unit: null,
    solution_text: null,
    solution_image_url: null,
    marks_correct: '4',
    marks_wrong: '-1',
    answers: {},
    ...overrides,
  } as Row;
}

describe('buildReview', () => {
  it('marks a right answer correct and awards the question its marks', () => {
    const [review] = buildReview([row({ answers: { q1: 'B' } })]);
    expect(review).toMatchObject({ outcome: 'correct', marks: 4, yourAnswer: 'B', correctAnswer: 'B' });
  });

  it('marks a wrong answer wrong and takes the negative mark', () => {
    const [review] = buildReview([row({ answers: { q1: 'A' } })]);
    expect(review).toMatchObject({ outcome: 'wrong', marks: -1, yourAnswer: 'A' });
  });

  /** Unattempted is zero, never negative — the student did not guess. */
  it('marks a missing answer unattempted and costs nothing', () => {
    const [review] = buildReview([row({ answers: {} })]);
    expect(review).toMatchObject({ outcome: 'unattempted', marks: 0, yourAnswer: null });
  });

  it('treats whitespace as unattempted rather than wrong', () => {
    const [review] = buildReview([row({ answers: { q1: '   ' } })]);
    expect(review).toMatchObject({ outcome: 'unattempted', marks: 0, yourAnswer: null });
  });

  /**
   * Case folding, exactly as the scorer does it. A client that recorded "b"
   * and one that recorded "B" chose the same option.
   */
  it('compares option letters case-insensitively', () => {
    const [review] = buildReview([row({ answers: { q1: 'b' } })]);
    expect(review.outcome).toBe('correct');
  });

  /** Integer answers compare numerically: 12, 12.0 and +12 are one answer. */
  it('compares integer answers numerically', () => {
    for (const given of ['12', '12.0', '+12', ' 12 ']) {
      const [review] = buildReview([
        row({ kind: 'integer', options: [], correct_answer: '12', answers: { q1: given } }),
      ]);
      expect(review.outcome, `"${given}" should be correct`).toBe('correct');
    }
  });

  /**
   * Shown back verbatim. A student checking a disputed mark needs the
   * characters they typed, not a normalised version — even when the
   * normalisation is what earned them the mark.
   */
  it('echoes the answer exactly as the student typed it', () => {
    const [review] = buildReview([
      row({ kind: 'integer', options: [], correct_answer: '12', answers: { q1: '12.0' } }),
    ]);
    expect(review.yourAnswer).toBe('12.0');
    expect(review.outcome).toBe('correct');
  });

  it('carries the solution and its figure through', () => {
    const [review] = buildReview([
      row({ solution_text: 'Use v² = u² + 2as.', solution_image_url: '/papers/images/sol' }),
    ]);
    expect(review).toMatchObject({
      solutionText: 'Use v² = u² + 2as.',
      solutionImageUrl: '/papers/images/sol',
    });
  });

  it('carries question and option figures through', () => {
    const [review] = buildReview([
      row({
        image_url: '/papers/images/fig',
        options: [
          { key: 'A', body: '', imageUrl: '/papers/images/oa' },
          { key: 'B', body: 'text', imageUrl: null },
        ],
      }),
    ]);
    expect(review.imageUrl).toBe('/papers/images/fig');
    expect(review.options[0]).toEqual({ key: 'A', body: '', imageUrl: '/papers/images/oa' });
    expect(review.options[1]).toEqual({ key: 'B', body: 'text' });
  });

  /** Per-question marks, so a paper that marks differently reviews that way. */
  it('uses the question’s own marks rather than the global rule', () => {
    const [correct] = buildReview([
      row({ marks_correct: '3', marks_wrong: '-2', answers: { q1: 'B' } }),
    ]);
    const [wrong] = buildReview([
      row({ marks_correct: '3', marks_wrong: '-2', answers: { q1: 'A' } }),
    ]);
    expect(correct.marks).toBe(3);
    expect(wrong.marks).toBe(-2);
  });

  it('never exposes a correct answer it was not given', () => {
    const [review] = buildReview([row({ correct_answer: null, answers: { q1: 'A' } })]);
    expect(review.correctAnswer).toBe('');
  });

  /* ---------------------------------------------------------------------- */

  /**
   * The agreement property, stated directly: the review and the scorer are
   * given the same paper and the same answers, and must reach the same totals.
   * If this ever fails, one of the two changed without the other.
   */
  it('agrees with scoreMcq on outcome counts and total marks', () => {
    const answerKey: AnswerKey = { q1: 'B', q2: 'C', q3: 'A', q61: '12', q62: '7' };
    const answers: AnswerMap = { q1: 'b', q2: 'D', q61: '12.0', q62: '' };

    const rows = Object.entries(answerKey).map(([ref, expected]) =>
      row({
        question_ref: ref,
        kind: ref.startsWith('q6') ? 'integer' : 'scq',
        options: ref.startsWith('q6') ? [] : [{ key: 'A', body: 'a' }, { key: 'B', body: 'b' }],
        correct_answer: expected,
        answers,
      }),
    );

    const review = buildReview(rows);
    const scored = scoreMcq(answerKey, answers);

    const tally = { correct: 0, wrong: 0, unattempted: 0 };
    let marks = 0;
    for (const question of review) {
      tally[question.outcome] += 1;
      marks += question.marks;
    }

    expect(tally.correct).toBe(scored.correct);
    expect(tally.wrong).toBe(scored.wrong);
    expect(tally.unattempted).toBe(scored.unattempted);
    expect(marks).toBe(scored.score);
    // And the marks are the advertised ones, not something this test invented.
    expect(marks).toBe(scored.correct * MCQ_MARKS.correct + scored.wrong * MCQ_MARKS.wrong);
  });
});
