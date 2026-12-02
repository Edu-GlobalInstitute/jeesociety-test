import { readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Admin sign-in is email and password. There is no second factor, and no
 * half-finished login state anywhere in the auth path.
 *
 * This is asserted rather than left to review because removing 2FA touched
 * five files across three packages, and a partial restoration is worse than
 * either state: Better Auth's two-factor plugin works by DELETING the session
 * at password sign-in and returning `{ twoFactorRedirect: true }` instead. If
 * the plugin came back without the pages that complete the challenge, every
 * admin sign-in would succeed at the password step and then strand the admin
 * with no session and nowhere to go -- which is close to what was happening
 * before it was removed, and which produces no server-side error at all.
 *
 * Reads the source: no database, no network, runs in CI.
 */

const apiSrc = dirname(dirname(fileURLToPath(import.meta.url)));

async function read(relative: string): Promise<string> {
  // CRLF is normalised: this repo checks out CRLF on Windows, and a pattern
  // written with a bare newline would silently match nothing there -- a guard
  // that fails against correct code is worse than no guard.
  return (await readFile(join(apiSrc, relative), 'utf8')).replace(/\r\n/g, '\n');
}

/** Source with comments removed, so prose about 2FA cannot fail these checks. */
function code(source: string): string {
  return source
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
    .replace(/\/\*[\s\S]*?\*\//g, '');
}

describe('two-factor authentication is gone', () => {
  it('does not register the twoFactor plugin', async () => {
    const auth = code(await read('auth.ts'));
    expect(auth).not.toMatch(/twoFactor\s*\(/);
    expect(auth).not.toMatch(/from\s+'better-auth\/plugins'/);
  });

  /*
   * The plugin key is omitted, not set to [].
   *
   * Not a style point: an empty array widens Better Auth's inferred session
   * user to {} and resolveSession stops compiling on session.user.id. Someone
   * tidying this up by "making the empty case explicit" would break the build
   * in a way whose cause is not obvious from the error.
   */
  it('omits the plugins key rather than passing an empty array', async () => {
    const auth = code(await read('auth.ts'));
    expect(auth).not.toMatch(/plugins:\s*\[\s*\]/);
  });

  /*
   * requireAdmin must not refuse anyone for a missing second factor. The
   * branch it used to carry read `require_2fa && !two_factor_enabled &&
   * grace_expired`, and with no way left to satisfy the middle term it would
   * lock every admin out permanently.
   */
  it('never refuses an admin for a missing second factor', async () => {
    const session = code(await read('middleware/session.ts'));
    expect(session).not.toMatch(/two_factor_enabled/);
    expect(session).not.toMatch(/mfa_required/);
    expect(session).not.toMatch(/grace_expired/);
  });

  it('keeps the protections that replace it', async () => {
    const session = code(await read('middleware/session.ts'));
    // The admin row is read per request, not trusted from the cookie.
    expect(session).toMatch(/adminStanding/);
    // Refusals are still recorded.
    expect(session).toMatch(/logAdminAccess/);
    expect(session).toMatch(/no_session/);
    expect(session).toMatch(/not_admin/);
  });

  /*
   * No route may still serve a two-factor endpoint, and no route may branch on
   * a flag that nothing sets.
   */
  it('leaves no two-factor handling in any route', async () => {
    const dir = join(apiSrc, 'routes');
    const offenders: string[] = [];
    for (const name of await readdir(dir)) {
      if (!name.endsWith('.ts')) continue;
      const source = code(await read(join('routes', name)));
      if (/two_factor_enabled|twoFactorEnabled|verify-totp|verify-backup-code|mfa_required/.test(source)) {
        offenders.push(name);
      }
    }
    expect(offenders, 'these routes still handle two-factor').toEqual([]);
  });
});
