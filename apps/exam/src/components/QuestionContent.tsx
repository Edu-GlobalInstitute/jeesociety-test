import { useMemo } from 'react';
import katex from 'katex';
import { figureSrc, parseSegments } from '@jee/shared';
import { BASE } from '../lib/api.js';

/**
 * Drawing question content: prose with inline maths, and figures.
 *
 * The splitting rules live in @jee/shared (`parseSegments`) because the
 * scorecard renders the same bodies after the paper and the two must agree.
 * What is here is only the drawing: KaTeX for maths runs, `<img>` for figures,
 * React text nodes for everything else.
 *
 * Nothing here parses HTML. KaTeX runs with `trust: false`, so `\href` and
 * `\url` are inert, and every non-maths run is a React text node, which React
 * escapes. An admin cannot put script into the exam page through a question
 * body — which matters because this page holds the student's only copy of
 * their answers.
 */

/**
 * One maths run.
 *
 * `throwOnError: false` makes KaTeX render a malformed expression as its own
 * source in red rather than throwing. A typo in one question must not blank
 * the paper: the student can still read the characters the author typed, and
 * the colour tells an invigilator which question is being asked about.
 */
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
    // KaTeX threw despite being told not to. Returning empty would delete the
    // formula, so hand back nothing and let the caller's text node stand.
    return '';
  }
}

export function RichText({ body }: { body: string }) {
  const segments = useMemo(() => parseSegments(body), [body]);

  return (
    <>
      {segments.map((segment, index) =>
        segment.kind === 'math' ? (
          <span
            key={index}
            className="math"
            // Built by KaTeX from the question body — never from anything a
            // student typed — with trust disabled, so no link or raw HTML can
            // come out of it.
            dangerouslySetInnerHTML={{ __html: renderMath(segment.value) }}
          />
        ) : (
          <span key={index}>{segment.value}</span>
        ),
      )}
    </>
  );
}

export interface FigureProps {
  url: string;
  /** What the figure belongs to, for the alt text a screen reader announces. */
  label: string;
}

/**
 * A figure.
 *
 * `loading="eager"` and no lazy attribute: every figure in the paper is warmed
 * as soon as the paper decrypts (see `preloadFigures`), and a lazy image that
 * waits for a scroll is an image that waits for the network at minute 150.
 * Width is capped in CSS rather than here so a narrow phone scales the figure
 * instead of scrolling sideways.
 */
export function Figure({ url, label }: FigureProps) {
  return (
    <figure className="figure">
      <img
        className="figure__img"
        src={figureSrc(url, BASE)}
        alt={label}
        loading="eager"
        decoding="async"
      />
    </figure>
  );
}
