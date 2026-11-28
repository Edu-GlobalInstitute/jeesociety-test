/**
 * Question content: splitting prose from maths.
 *
 * Lives here, with no React, because two surfaces render question bodies — the
 * exam client during the paper and the scorecard afterwards — and they must
 * agree character for character. A formula that typesets during the test and
 * breaks in the review is a support call from a student who thinks they were
 * shown a different question.
 *
 * The only markup is `$…$` for maths. Not Markdown: a question body is prose
 * and formulas, and every additional special character is one more way for an
 * author's asterisk or underscore to silently change what 10,000 students
 * read. `\$` is a literal dollar, which is what a question about money needs.
 */

/**
 * How far a single `$…$` run may stretch before the opening `$` is treated as
 * an ordinary character. Long enough for any real formula, short enough that a
 * stray dollar sign cannot swallow the rest of a question.
 */
export const MAX_MATH_RUN = 400;

export interface ContentSegment {
  kind: 'text' | 'math';
  value: string;
}

/**
 * Splits a body into text and maths runs.
 *
 * An unpaired `$` is kept as text rather than treated as an opening delimiter,
 * because the alternative is a stem that silently disappears at minute 150.
 * The bias throughout is to show the author's characters rather than nothing.
 */
export function parseSegments(body: string): ContentSegment[] {
  const segments: ContentSegment[] = [];
  let text = '';

  const flush = () => {
    if (text) {
      segments.push({ kind: 'text', value: text });
      text = '';
    }
  };

  for (let i = 0; i < body.length; i += 1) {
    const char = body[i];

    if (char === '\\' && body[i + 1] === '$') {
      text += '$';
      i += 1;
      continue;
    }

    if (char === '$') {
      let end = -1;
      for (let j = i + 1; j < body.length && j - i <= MAX_MATH_RUN; j += 1) {
        if (body[j] === '$' && body[j - 1] !== '\\') {
          end = j;
          break;
        }
      }

      const math = end > i + 1 ? body.slice(i + 1, end) : '';
      if (end === -1 || math.trim().length === 0) {
        // Unpaired, or `$$` with nothing between. Keep the character.
        text += '$';
        continue;
      }

      flush();
      segments.push({ kind: 'math', value: math });
      i = end;
      continue;
    }

    text += char;
  }

  flush();
  return segments;
}

/** Whether a body contains any maths at all — lets a caller skip KaTeX work. */
export function hasMath(body: string): boolean {
  return parseSegments(body).some((segment) => segment.kind === 'math');
}

/**
 * Every figure URL in a set of questions, for warming the cache before they are
 * needed. Shaped structurally rather than against `Question` so the scorecard's
 * review rows, which carry `imageUrl: string | null`, fit it too.
 */
export function figureUrls(
  questions: readonly {
    imageUrl?: string | null;
    solutionImageUrl?: string | null;
    options?: readonly { imageUrl?: string | null }[];
  }[],
): string[] {
  const urls = new Set<string>();
  for (const question of questions) {
    if (question.imageUrl) urls.add(question.imageUrl);
    if (question.solutionImageUrl) urls.add(question.solutionImageUrl);
    for (const option of question.options ?? []) {
      if (option.imageUrl) urls.add(option.imageUrl);
    }
  }
  return [...urls];
}
