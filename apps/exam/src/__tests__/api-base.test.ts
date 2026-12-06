import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * The exam client must call the API on its own origin.
 *
 * This is the bug that has now shipped twice, and it is invisible in every
 * log. The session is a cookie issued SameSite=Lax. A Lax cookie is not
 * attached to a cross-site fetch -- `credentials: 'include'` does not override
 * it, and CORS on the server cannot help, because the browser decides before
 * the request is sent. So pointing the client at the API's own host makes
 * every call arrive unauthenticated, the API answers a correct 401, and the
 * student is shown "Sign in to reach your test" while already signed in.
 * Signing in again returns them to the same screen.
 *
 * The source is read rather than the module imported because the value is
 * decided at module load from import.meta.env, which vitest resolves to its
 * own environment rather than a production build's.
 */
const source = readFileSync(resolve(__dirname, '../lib/api.ts'), 'utf8').replace(/\r\n/g, '\n');

describe('the API base the exam client uses', () => {
  it('falls back to a same-origin path in production, not to the API host', () => {
    // The production fallback must be relative. Anything absolute is a
    // different origin than the page, whatever host it names.
    expect(source).toMatch(/import\.meta\.env\.PROD\s*\?\s*'\/api'/);
  });

  it('refuses a cross-origin VITE_API_URL in a production build', () => {
    // A value left in the Cloudflare dashboard must not be honoured: that is
    // how this reached students the first time.
    expect(source).toMatch(/if\s*\(!import\.meta\.env\.PROD\)\s*return configured;/);
    expect(source).toMatch(/return '\/api';/);
  });

  it('still honours a relative VITE_API_URL, which is same-origin by construction', () => {
    expect(source).toMatch(/configured\.startsWith\('\/'\)/);
  });

  it('never uses the raw env var as the base without passing it through the guard', () => {
    // The original line was `const BASE = import.meta.env.VITE_API_URL ?? ...`.
    // Assigning the env var straight to BASE is the exact shape of the bug.
    expect(source).not.toMatch(/const BASE\s*=\s*import\.meta\.env\.VITE_API_URL/);
  });
});
