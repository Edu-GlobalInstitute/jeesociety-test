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

/**
 * A figure path, resolved against the origin that actually serves it.
 *
 * Question images are stored as `/papers/images/<id>`: a path on the API's
 * own origin, which is what the upload route returns and what the paper blob
 * carries. The storage format is right -- it survives the API moving host --
 * but it is NOT a URL any client can put in an `<img src>` unchanged.
 *
 * The exam client and the scorecard did exactly that. Served from
 * test.jeesociety.in, a bare `/papers/images/x` resolves against THAT origin,
 * where no such route exists, and the browser gets the site's 404 page. Every
 * figure in the paper was a broken image: diagram questions unanswerable, and
 * nothing in any server log to show it, because the request never reached the
 * API at all.
 *
 * Passing the client's own API base -- `/api` in production, which the Pages
 * proxy forwards -- puts the request back on a path that resolves.
 *
 * Absolute URLs are returned untouched: a question may legitimately reference
 * an image hosted elsewhere, and prefixing one would corrupt it.
 *
 * @param url  the stored value, or null/undefined for a question with no figure
 * @param base the API base this client uses (e.g. '/api'); '' leaves the path bare
 */
export function figureSrc(
  url: string | null | undefined,
  base: string,
): string | undefined {
  if (!url) return undefined;
  // Already absolute, or a protocol-relative URL: not ours to rewrite.
  if (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(url)) return url;
  // Trailing slash on the base plus the path's leading slash would give `//`,
  // which a browser reads as a protocol-relative URL and sends to another host.
  return `${base.replace(/\/$/, '')}${url}`;
}
