'use client';

import { useMemo, useState } from 'react';
import katex from 'katex';
import { figureSrc, parseSegments } from '@jee/shared';
import { API_BASE } from '../../lib/api';

/**
 * The question-by-question review, shown once results are released.
 *
 * What a student came for after the score itself: which ones they got wrong,
 * what the paper wanted instead, and why. The solution is collapsed by default
 * — 75 open solutions is a wall nobody reads — and opens one at a time.
 *
 * Rendering matches the exam client deliberately: the same `parseSegments` from
 * @jee/shared, the same KaTeX options, the same figure markup. A formula that
 * typeset during the paper and broke here would read as a different question.
 */

export interface ReviewQuestion {
  id: string;
  subject: string;
  /** Syllabus placement, for the analysis report. Absent from the paper itself. */
  chapter: string | null;
  topic: string | null;
  difficulty: string | null;
  kind: 'scq' | 'integer';
  body: string;
  imageUrl: string | null;
  options: { key: string; body: string; imageUrl?: string }[];
  unit: string | null;
  yourAnswer: string | null;
  correctAnswer: string;
  outcome: 'correct' | 'wrong' | 'unattempted';
  marks: number;
  /** The question's own marking, so the report can price what was missed. */
  marksCorrect: number;
  marksWrong: number;
  solutionText: string | null;
  solutionImageUrl: string | null;
}

function renderMath(value: string): string {
  try {
    return katex.renderToString(value, {
      throwOnError: false,
      errorColor: '#b42318',
      trust: false,
      strict: false,
      output: 'htmlAndMathml',
    });
  } catch {
    return '';
  }
}

function RichText({ body }: { body: string }) {
  const segments = useMemo(() => parseSegments(body), [body]);
  return (
    <>
      {segments.map((segment, index) =>
        segment.kind === 'math' ? (
          <span
            key={index}
            className="math"
            // KaTeX output from the question body, trust disabled. Never
            // anything a student typed.
            dangerouslySetInnerHTML={{ __html: renderMath(segment.value) }}
          />
        ) : (
          <span key={index}>{segment.value}</span>
        ),
      )}
    </>
  );
}

function Figure({ url, label }: { url: string; label: string }) {
  return (
    <figure className="rv__figure">
      <img
        className="rv__img"
        src={figureSrc(url, API_BASE)}
        alt={label}
        loading="lazy"
        decoding="async"
      />
    </figure>
  );
}

const OUTCOME_LABEL: Record<ReviewQuestion['outcome'], string> = {
  correct: 'Correct',
  wrong: 'Wrong',
  unattempted: 'Not attempted',
};

/**
 * One reviewed question.
 *
 * The outcome is stated in words as well as colour. A scorecard read by a
 * colour-blind student, or printed in grayscale by a parent, has to say which
 * ones were wrong rather than only tint them.
 */
function ReviewRow({ question, number }: { question: ReviewQuestion; number: number }) {
  const [open, setOpen] = useState(false);
  const hasSolution = Boolean(question.solutionText || question.solutionImageUrl);

  return (
    <li className={`rv rv--${question.outcome}`}>
      <div className="rv__head">
        <span className="rv__num tnum">Q{number}</span>
        <span className={`rv__badge rv__badge--${question.outcome}`}>
          {OUTCOME_LABEL[question.outcome]}
        </span>
        <span className="rv__marks tnum">
          {question.marks > 0 ? `+${question.marks}` : question.marks}
        </span>
      </div>

      <div className="rv__body">
        <RichText body={question.body} />
      </div>
      {question.imageUrl ? (
        <Figure url={question.imageUrl} label={`Figure for question ${number}`} />
      ) : null}

      {question.kind === 'scq' ? (
        <ul className="rv__options">
          {question.options.map((option) => {
            const isCorrect = option.key === question.correctAnswer;
            const isYours = option.key === question.yourAnswer;
            return (
              <li
                key={option.key}
                className={[
                  'rv__option',
                  isCorrect ? 'rv__option--correct' : '',
                  isYours && !isCorrect ? 'rv__option--yours' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span className="rv__key">{option.key}</span>
                <span className="rv__optionBody">
                  {option.body ? <RichText body={option.body} /> : null}
                  {option.imageUrl ? (
                    <Figure url={option.imageUrl} label={`Option ${option.key}`} />
                  ) : null}
                </span>
                <span className="rv__tag">
                  {isCorrect ? 'Correct answer' : isYours ? 'Your answer' : ''}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <dl className="rv__integer">
          <div>
            <dt>Your answer</dt>
            {/* Verbatim: a student checking a disputed mark needs the
                characters they typed, not a tidied version of them. */}
            <dd className="tnum">{question.yourAnswer ?? '—'}</dd>
          </div>
          <div>
            <dt>Correct answer</dt>
            <dd className="tnum">
              {question.correctAnswer}
              {question.unit ? ` ${question.unit}` : ''}
            </dd>
          </div>
        </dl>
      )}

      {hasSolution ? (
        <>
          <button
            type="button"
            className="rv__toggle"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? 'Hide solution' : 'Show solution'}
          </button>
          {open ? (
            <div className="rv__solution">
              {question.solutionText ? (
                <div className="rv__solutionText">
                  <RichText body={question.solutionText} />
                </div>
              ) : null}
              {question.solutionImageUrl ? (
                <Figure url={question.solutionImageUrl} label={`Solution to question ${number}`} />
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}
    </li>
  );
}

/**
 * The whole review, grouped by subject in paper order.
 *
 * A filter rather than a search: after a 3-hour paper the question a student
 * has is "which ones did I get wrong", and making that one click is the whole
 * point of showing this at all.
 */
export function QuestionReview({ review }: { review: ReviewQuestion[] }) {
  const [filter, setFilter] = useState<'all' | ReviewQuestion['outcome']>('all');

  const counts = useMemo(() => {
    const tally = { all: review.length, correct: 0, wrong: 0, unattempted: 0 };
    for (const question of review) tally[question.outcome] += 1;
    return tally;
  }, [review]);

  // Numbered over the whole paper, not within the filter, so "Q43" means the
  // same thing here as it did on the day.
  const numbered = useMemo(
    () => review.map((question, index) => ({ question, number: index + 1 })),
    [review],
  );

  const bySubject = useMemo(() => {
    const groups: { subject: string; items: typeof numbered }[] = [];
    for (const entry of numbered) {
      if (filter !== 'all' && entry.question.outcome !== filter) continue;
      const last = groups[groups.length - 1];
      if (last && last.subject === entry.question.subject) last.items.push(entry);
      else groups.push({ subject: entry.question.subject, items: [entry] });
    }
    return groups;
  }, [numbered, filter]);

  if (review.length === 0) return null;

  return (
    <section className="rv__wrap">
      <h2 className="rv__title">Question by question</h2>

      <div className="rv__filters" role="group" aria-label="Filter questions">
        {(['all', 'wrong', 'unattempted', 'correct'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={`rv__filter${filter === key ? ' rv__filter--on' : ''}`}
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {key === 'all' ? 'All' : OUTCOME_LABEL[key]}
            <span className="rv__count tnum">{counts[key]}</span>
          </button>
        ))}
      </div>

      {bySubject.length === 0 ? (
        <p className="rv__empty">Nothing in this group — which is the good kind of empty.</p>
      ) : (
        bySubject.map((group) => (
          <div key={`${group.subject}-${group.items[0]?.number}`}>
            <h3 className="rv__subject">{group.subject}</h3>
            <ol className="rv__list">
              {group.items.map(({ question, number }) => (
                <ReviewRow key={question.id} question={question} number={number} />
              ))}
            </ol>
          </div>
        ))
      )}
    </section>
  );
}
