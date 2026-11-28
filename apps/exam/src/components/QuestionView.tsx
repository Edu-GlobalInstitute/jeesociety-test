import { useEffect, useRef } from 'react';
import { LIMITS, type Question } from '@jee/shared';
import { Figure, RichText } from './QuestionContent.js';

/**
 * One question, laid out the way the national pattern lays it out: the number
 * and its section on one line, the stem under it, and the options as full-width
 * rows a student can hit anywhere.
 *
 * The controls are not here — they live in the action bar at the foot of the
 * exam screen, fixed, so that a long stem scrolls under them instead of pushing
 * "Save & next" off the bottom of a laptop screen.
 */

export interface QuestionViewProps {
  question: Question;
  /** 1-based position in the whole paper, as the student counts it. */
  number: number;
  /** How many questions the paper has, for "Question 12 / 75". */
  total: number;
  value: string;
  onChange: (value: string) => void;
}

/**
 * Keeps the field to something that can be marked: an optional sign, digits and
 * at most one decimal point. Filtering as they type beats validating on submit —
 * a student who cannot see why their answer was rejected at minute 170 has no
 * way to recover, and there is no one to ask.
 *
 * A minus anywhere in the input makes the value negative, rather than only one
 * in front. Someone who types "4" and then the minus key meant −4, and a
 * keypress that does nothing at all reads as a broken field; this way the sign
 * appears where they can see it and press again to remove it.
 *
 * Not a correctness check. "9." and "-" are allowed through while being typed;
 * scoring treats anything that is not a finite number as a wrong answer.
 */
export function filterIntegerInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.\-]/g, '');
  const negative = cleaned.includes('-');
  const digits = cleaned.replace(/-/g, '');
  const [whole, ...rest] = digits.split('.');
  const joined = rest.length > 0 ? `${whole}.${rest.join('')}` : whole ?? '';
  return `${negative ? '-' : ''}${joined}`.slice(0, LIMITS.maxAnswerChars);
}

/**
 * Section A is the single-correct block, Section B the numerical one — the
 * same two-section shape as the paper these students are sitting this for.
 */
export function sectionLabel(question: Question): string {
  return question.kind === 'scq' ? 'Section A' : 'Section B';
}

export function kindLabel(question: Question): string {
  return question.kind === 'scq' ? 'Single correct' : 'Numerical';
}

export function QuestionView({ question, number, total, value, onChange }: QuestionViewProps) {
  const input = useRef<HTMLInputElement>(null);

  // Focus moves with the question so keyboard navigation does not strand the
  // student in the palette.
  useEffect(() => {
    if (question.kind === 'integer') input.current?.focus();
  }, [question.id, question.kind]);

  return (
    <article className="q-card">
      <header className="q-head">
        <h1 className="q-head__number">
          Question {number}
          <span className="q-head__total"> / {total}</span>
        </h1>
        <div className="q-head__chips">
          <span className="q-chip">{sectionLabel(question)}</span>
          <span className="q-chip">{kindLabel(question)}</span>
        </div>
      </header>

      <p className="question__body">
        <RichText body={question.body} />
      </p>

      {question.imageUrl ? (
        <Figure url={question.imageUrl} label={`Figure for question ${number}`} />
      ) : null}

      {question.kind === 'scq' ? (
        <fieldset className="opts">
          <legend className="sr-only">Choose one option</legend>
          {question.options.map((option) => (
            <label
              key={option.key}
              className={`opt${value === option.key ? ' opt--selected' : ''}`}
            >
              <input
                type="radio"
                name={question.id}
                value={option.key}
                checked={value === option.key}
                onChange={() => onChange(option.key)}
              />
              <span className="opt__radio" aria-hidden="true" />
              <span className="opt__key" aria-hidden="true">
                {option.key}.
              </span>
              <span className="opt__body">
                {option.body ? <RichText body={option.body} /> : null}
                {option.imageUrl ? (
                  <Figure url={option.imageUrl} label={`Option ${option.key}`} />
                ) : null}
              </span>
            </label>
          ))}
        </fieldset>
      ) : (
        <>
          <div className="q-integer">
            <input
              ref={input}
              className="q-integer__input"
              // `text` with inputMode rather than type="number": a number field
              // scrolls its value on a trackpad gesture and silently swallows
              // what it considers invalid, both of which lose a student's answer.
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              maxLength={LIMITS.maxAnswerChars}
              value={value}
              aria-label={`Answer to question ${number}`}
              placeholder="Your answer"
              onChange={(event) => onChange(filterIntegerInput(event.target.value))}
            />
            {question.unit ? (
              <span className="q-integer__unit" aria-hidden="true">
                {question.unit}
              </span>
            ) : null}
          </div>
          <p className="q-integer__hint">
            Digits only{question.unit ? `, in ${question.unit}` : ''}. Saved as you type.
          </p>
        </>
      )}
    </article>
  );
}
