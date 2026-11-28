import type { Paper } from '@jee/shared';

/**
 * The question palette: the right-hand panel of a test centre screen, and the
 * one object in this interface a student has met before.
 *
 * Five states, in the order the national pattern puts them: not visited, not
 * answered, answered, marked for review, and answered *and* marked. Colour
 * carries the meaning, and shape carries it a second time — review states are
 * circles, the rest are squares — so the panel still reads in grayscale and to
 * a colour-blind student.
 *
 * The counts above the grid are for the whole paper, not the section on
 * screen: "how much is left" is a question about the paper.
 */

export type QuestionStatus =
  | 'not-visited'
  | 'not-answered'
  | 'answered'
  | 'review'
  | 'answered-review';

export function questionStatus(params: {
  answered: boolean;
  visited: boolean;
  marked: boolean;
}): QuestionStatus {
  if (params.marked) return params.answered ? 'answered-review' : 'review';
  if (params.answered) return 'answered';
  return params.visited ? 'not-answered' : 'not-visited';
}

export interface StatusCounts {
  'not-visited': number;
  'not-answered': number;
  answered: number;
  review: number;
  'answered-review': number;
}

export function countStatuses(params: {
  paper: Paper;
  answers: Record<string, string>;
  visited: Set<string>;
  marked: Set<string>;
}): StatusCounts {
  const counts: StatusCounts = {
    'not-visited': 0,
    'not-answered': 0,
    answered: 0,
    review: 0,
    'answered-review': 0,
  };
  for (const question of params.paper.questions) {
    counts[
      questionStatus({
        answered: (params.answers[question.id] ?? '').trim().length > 0,
        visited: params.visited.has(question.id),
        marked: params.marked.has(question.id),
      })
    ] += 1;
  }
  return counts;
}

/**
 * The five states and what each is called, in the order the national pattern
 * puts them.
 *
 * Exported because the instructions screen prints this same legend before the
 * paper opens. Two copies of it would be two things to keep in step, and the
 * copy a student reads first is the one that would go stale.
 */
export const PALETTE_LEGEND: { status: QuestionStatus; label: string; wide?: boolean }[] = [
  { status: 'not-visited', label: 'Not visited' },
  { status: 'not-answered', label: 'Not answered' },
  { status: 'answered', label: 'Answered' },
  { status: 'review', label: 'Review' },
  { status: 'answered-review', label: 'Answered & marked for review', wide: true },
];

export interface NavigatorProps {
  paper: Paper;
  answers: Record<string, string>;
  visited: Set<string>;
  markedForReview: string[];
  currentId: string;
  /** The section whose numbers are on screen. Follows the current question. */
  subject: string;
  subjectLabel: string;
  candidate: { name: string; roll: string };
  /** Only true on a narrow screen, where the palette is a drawer. */
  open: boolean;
  onSelect: (questionId: string) => void;
}

function PersonIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0 1.8c-3.6 0-8 1.8-8 4.2v2h16v-2c0-2.4-4.4-4.2-8-4.2Z" />
    </svg>
  );
}

export function Navigator({
  paper,
  answers,
  visited,
  markedForReview,
  currentId,
  subject,
  subjectLabel,
  candidate,
  open,
  onSelect,
}: NavigatorProps) {
  const marked = new Set(markedForReview);
  const counts = countStatuses({ paper, answers, visited, marked });

  // Paper-wide numbering, so a cell reads the same as the question header the
  // student is looking at: cell 38 is "Question 38 / 75".
  const numbered = paper.questions.map((question, index) => ({ question, number: index + 1 }));
  const section = numbered.filter((entry) => entry.question.subject === subject);

  return (
    <aside
      id="question-palette"
      className={`ex-palette${open ? ' ex-palette--open' : ''}`}
      aria-label="Question palette"
    >
      <div className="pal-candidate">
        <span className="pal-candidate__avatar" aria-hidden="true">
          <PersonIcon />
        </span>
        <span style={{ minWidth: 0 }}>
          <span className="pal-candidate__name">{candidate.name}</span>
          <span className="pal-candidate__roll">Roll no {candidate.roll}</span>
        </span>
      </div>

      <div className="pal-legend">
        {PALETTE_LEGEND.map((item) => (
          <span
            key={item.status}
            className={`pal-legend__item${item.wide ? ' pal-legend__item--wide' : ''}`}
          >
            <span className={`pal-badge pal-badge--${item.status}`}>
              {item.status === 'answered-review' ? '' : counts[item.status]}
            </span>
            {item.label}
          </span>
        ))}
      </div>

      <h2 className="pal-subject">{subjectLabel}</h2>

      <div className="pal-grid">
        {section.map(({ question, number }) => {
          const answered = (answers[question.id] ?? '').trim().length > 0;
          const status = questionStatus({
            answered,
            visited: visited.has(question.id),
            marked: marked.has(question.id),
          });
          return (
            <button
              type="button"
              key={question.id}
              className={`pal-cell pal-cell--${status}${
                question.id === currentId ? ' pal-cell--current' : ''
              }`}
              onClick={() => onSelect(question.id)}
              aria-current={question.id === currentId ? 'true' : undefined}
              aria-label={`Question ${number}, ${
                status === 'not-visited'
                  ? 'not visited'
                  : status === 'not-answered'
                    ? 'not answered'
                    : status === 'answered'
                      ? 'answered'
                      : status === 'review'
                        ? 'marked for review'
                        : 'answered and marked for review'
              }`}
            >
              {number}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
