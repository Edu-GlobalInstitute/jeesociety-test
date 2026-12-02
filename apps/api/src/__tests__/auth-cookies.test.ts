import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The session and two-factor cookies must be SameSite=Lax, never None.
 *
 * This guards the bug that stopped admins signing in: a correct authenticator
 * code answered "That code was not accepted".
 *
 * The chain is worth writing down, because no single piece of it looks wrong.
 *
 *   1. The site and the API used to be on separate origins, so the cookies
 *      were issued SameSite=None -- the only value a browser sends cross-site.
 *   2. functions/api/[[path]].js was then added, proxying /api/* so that the
 *      browser only ever talks to one origin. Every auth request became
 *      same-site. The cookie attributes were never revisited.
 *   3. SameSite=None is not merely unnecessary at that point, it is actively
 *      harmful: it requires Secure, and Safari's ITP treats such a cookie as
 *      cross-site tracking even on a first-party request. A browser that
 *      declines to store it leaves no trace in any server log.
 *   4. Better Auth's two-factor flow DELETES the session at password sign-in
 *      and keeps the half-finished login entirely in a ten-minute
 *      `two_factor` cookie. So that cookie is the one that pays: if it is not
 *      stored, /auth/two-factor/verify-totp arrives with no challenge and is
 *      refused 401 "invalid two factor cookie" -- which the code screen
 *      reported to the admin as a bad code.
 *
 * The admin sees a working password, a correct authenticator, and a screen
 * blaming the six digits. Nothing in the logs says otherwise. That is why this
 * is asserted rather than left to review.
 *
 * Reads the source: no database, no network, runs in CI.
 */

const authSource = await readFile(
  join(dirname(fileURLToPath(import.meta.url)), '..', 'auth.ts'),
  'utf8',
);

/*
 * Normalised, and NOT comment-stripped.
 *
 * The comment above the fix explains why None was wrong, so it necessarily
 * contains the word. Stripping comments is the usual way to stop prose
 * satisfying a check about code, but here the assertions are written to read
 * the attribute values themselves, which is more precise than either.
 *
 * CRs go first: this repo checks out CRLF on Windows, and a pattern written
 * with a bare newline silently matches nothing there -- the test would fail
 * against correct code, which is the worst way for a guard to behave.
 */
const source = authSource.replace(/\r\n/g, '\n');

/** The defaultCookieAttributes object literal, whatever is currently in it. */
function cookieAttributesBlock(): string {
  const at = source.indexOf('defaultCookieAttributes');
  if (at === -1) return '';
  const open = source.indexOf('{', at);
  const close = source.indexOf('}', open);
  return source.slice(open, close + 1);
}

describe('auth cookie attributes', () => {
  const block = cookieAttributesBlock();

  it('sets defaultCookieAttributes at all', () => {
    expect(block).not.toBe('');
  });

  /*
   * The invariant. A conditional is as bad as a literal here: the broken
   * version read `env.NODE_ENV === 'production' ? 'none' : 'lax'`, which is
   * exactly the shape that makes the failure production-only and therefore
   * invisible in every local test.
   */
  it('never issues SameSite=None', () => {
    expect(block.toLowerCase()).not.toContain("'none'");
    expect(block.toLowerCase()).not.toContain('"none"');
  });

  it('issues SameSite=Lax', () => {
    expect(block).toMatch(/sameSite:\s*'lax'/);
  });

  /*
   * Lax unconditionally, in development too. Both ends are on localhost there,
   * which is same-site, so there was never a reason for the two environments
   * to differ -- and a cookie that behaves one way locally and another in
   * production is a bug that can only be found in production.
   */
  it('uses the same SameSite value in every environment', () => {
    const sameSiteLine = block.match(/sameSite:[^,\n]*/)?.[0] ?? '';
    expect(sameSiteLine).not.toContain('NODE_ENV');
    expect(sameSiteLine).not.toContain('?');
  });

  /*
   * Secure stays environment-dependent, and must: a Secure cookie is never
   * stored over plain http, so forcing it on would break local development
   * over http://localhost.
   */
  it('keeps Secure on in production', () => {
    expect(block).toMatch(/secure:\s*env\.NODE_ENV === 'production'/);
  });
});
