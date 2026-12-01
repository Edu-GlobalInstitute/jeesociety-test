import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The auth limiter has to be mounted before Better Auth's handler.
 *
 * This guards a real bug. The limiter mount sat *below* the handler mount, and
 * Express runs middleware in registration order -- so the handler answered
 * every /auth request and returned, and the limiter never ran once. Better
 * Auth's own limiter is switched off at the same time (`rateLimit: { enabled:
 * false }` in auth.ts, deliberately, because the two double-counted), which
 * left sign-in, TOTP verification and backup-code verification with no
 * brute-force protection at all. A six-digit TOTP is a million guesses, and an
 * attacker holding the admin password could grind it unthrottled.
 *
 * Nothing about the broken version looked wrong. Both lines were present, both
 * carried careful comments about keying on the client address, and the only
 * symptom was an absence: no 429s, ever. That is why the ordering is asserted
 * here rather than left to review.
 *
 * Reads the source rather than making requests, so it needs no database and no
 * network, and it fails on the mount order itself rather than on a rate limit
 * that happens to trigger.
 */

const appSource = await readFile(
  join(dirname(fileURLToPath(import.meta.url)), '..', 'app.ts'),
  'utf8',
);

/*
 * Line endings are normalised, and the anchors are regexes.
 *
 * Two things bit while writing this test, both of which made it fail against
 * correct code -- the worst way for a guard to behave:
 *
 *   1. This repo checks out CRLF on Windows, so an anchor containing a bare
 *      newline matched nothing and every offset came back as -1.
 *   2. Stripping comments first (the obvious way to stop prose satisfying a
 *      check about code) breaks on this file specifically: the handler mounts
 *      on the Express 5 named wildcard for /auth, and the slash-star inside
 *      that string literal reads as a block-comment opener, so the regex ate
 *      the rest of the file.
 *
 * Hence: normalise the CRs, match with `\s*` where a line break falls, and do
 * not strip anything. Each anchor includes the app.use( / app.all( call text,
 * so a comment mentioning a route cannot be mistaken for the mount itself.
 */
const source = appSource.replace(/\r\n/g, '\n');

const LIMITER_MOUNT = /app\.use\(\s*'\/auth',/;
const HANDLER_MOUNT = /app\.all\('\/auth\//;

describe('auth rate limiting', () => {
  const limiterAt = source.search(LIMITER_MOUNT);
  const handlerAt = source.search(HANDLER_MOUNT);

  it('mounts a rate limiter on /auth', () => {
    expect(limiterAt).toBeGreaterThan(-1);
    expect(source).toMatch(/createRateLimiter\(/);
  });

  it("mounts Better Auth's handler on /auth", () => {
    expect(handlerAt).toBeGreaterThan(-1);
  });

  /*
   * The invariant this file exists for. Express matches in mount order, so a
   * limiter registered after the handler is unreachable for every path the
   * handler answers -- which is every path under /auth, including
   * two-factor/verify-totp.
   */
  it('mounts the limiter BEFORE the auth handler', () => {
    expect(limiterAt).toBeGreaterThan(-1);
    expect(handlerAt).toBeGreaterThan(-1);
    expect(limiterAt).toBeLessThan(handlerAt);
  });

  /*
   * Keyed on clientKey, not req.ip.
   *
   * With a proxy in front, a wrong `trust proxy` hop count makes req.ip the
   * proxy's own address, putting every user in one bucket -- that is how a
   * correct password once answered "Too many requests" to someone on their
   * first attempt of the day.
   */
  it('keys the auth limiter on the client address, not req.ip', () => {
    const mount = source.slice(limiterAt, handlerAt);
    expect(mount).toMatch(/key:\s*clientKey/);
    expect(mount).not.toMatch(/key:\s*\(?\s*req\s*\)?\s*=>\s*req\.ip/);
  });

  /*
   * A 429 with no message reads as a server fault to whoever is signing in,
   * so the limiter answers in its own words rather than the default.
   */
  it('gives the 429 a message a person can act on', () => {
    const mount = source.slice(limiterAt, handlerAt);
    expect(mount).toMatch(/message:\s*'[^']+'/);
  });
});
