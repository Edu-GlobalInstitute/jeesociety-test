import { useMemo } from 'react';
import katex from 'katex';

/**
 * Pulls KaTeX's webfonts down during the lobby.
 *
 * KaTeX ships its glyphs as separate font files and the browser fetches each
 * one lazily, when a character that needs it is first painted. Left alone that
 * happens at minute 0 — the same instant 10,000 students are asking for their
 * decryption key — and until the fonts land every formula is drawn in a
 * fallback face, so the paper visibly reflows under them as they start reading.
 *
 * Rendering one formula off-screen in the lobby moves that cost to a minute
 * where there is time for it and a failure is recoverable. The expression is
 * chosen to touch the four faces a JEE paper actually uses: upright text, maths
 * italic, bold, and the size-variant glyphs that integrals and roots pull in.
 *
 * Hidden from assistive technology and from layout: it is a network warm-up,
 * not content, and a screen reader announcing a stray integral in the lobby
 * would be a bug of its own.
 */

const WARMUP = String.raw`\int_0^2 \mathbf{F} = m\mathbf{a}\,\sqrt{x^2 + 1}\;\frac{1}{2}\text{ m/s}^2`;

export function MathWarmup() {
  const html = useMemo(() => {
    try {
      return katex.renderToString(WARMUP, { throwOnError: false, trust: false, strict: false });
    } catch {
      return '';
    }
  }, []);

  if (!html) return null;

  return (
    <div
      aria-hidden="true"
      // Not `display: none`: a hidden element is never painted, and an unpainted
      // glyph is a font the browser does not fetch — which would defeat the
      // whole purpose. Off-screen and zero-height keeps it out of the way while
      // still making the browser do the work.
      style={{
        position: 'absolute',
        width: 1,
        height: 1,
        overflow: 'hidden',
        clip: 'rect(0 0 0 0)',
        clipPath: 'inset(50%)',
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
