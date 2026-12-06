import {
  KeyResponseSchema,
  RegisterResponseSchema,
  SubmitResponseSchema,
  SyncResponseSchema,
  TestStatusResponseSchema,
  type SubmitRequest,
  type SyncRequest,
} from '@jee/shared';

/**
 * The API client. Every response is parsed through the shared schema, so a
 * server change that breaks the contract shows up here as a clear error rather
 * than as undefined propagating into the exam UI.
 */

/**
 * Where the API lives, from this client's point of view.
 *
 * In production: `/api` on whatever origin served this page, which is the
 * site's proxy to the API (functions/api/[[path]].js). NOT the API's own host.
 *
 * This is the whole sign-in story and it is worth stating plainly. The session
 * is a cookie issued `SameSite=Lax`. A Lax cookie is never attached to a
 * cross-site fetch -- `credentials: 'include'` does not override that, and no
 * amount of CORS on the server side changes it, because the browser decides
 * before the request leaves. Point this at https://api.jeesociety.in while the
 * page is served from test.jeesociety.in and every call arrives with no
 * session: the student signs in on the site, clicks through to the paper, and
 * the exam app shows them "Sign in to reach your test". Signing in again lands
 * them back in the same place, because they were signed in the whole time.
 *
 * That is exactly what happened in production, and nothing in any log says a
 * cookie was never sent -- the API answers a perfectly correct 401.
 *
 * So a production build refuses a cross-origin value rather than honouring it,
 * the same way the web app refuses NEXT_PUBLIC_API_URL. A VITE_API_URL left in
 * the Cloudflare dashboard would otherwise reinstate the bug silently, and the
 * difference would live between the repository and the running site.
 *
 * Development is exempt: there is no proxy in front of `vite dev`, and both
 * origins are the developer's own machine.
 */
function apiBase(): string {
  const configured = import.meta.env.VITE_API_URL;
  if (!configured) return import.meta.env.PROD ? '/api' : 'http://localhost:3000';
  // A relative base is same-origin by construction, so it is always honoured.
  if (configured.startsWith('/')) return configured;
  if (!import.meta.env.PROD) return configured;
  console.warn(
    `VITE_API_URL="${configured}" ignored: the exam client must call the API on its own `
      + 'origin, or the SameSite=Lax session cookie is not sent and every student appears '
      + 'signed out. Using "/api".',
  );
  return '/api';
}

/**
 * Exported because figures need it too.
 *
 * A question's imageUrl is a path on the API's origin, so an <img> has to be
 * given the same base these fetches use. Taking it from here rather than
 * reading the env var again means the two can never disagree -- and the guard
 * above is applied once, in one place.
 */
export const BASE = apiBase();

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function call(path: string, init: RequestInit = {}): Promise<unknown> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    // The session is a cookie, so every call is credentialed.
    credentials: 'include',
    headers: {
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...init.headers,
    },
  });

  const text = await response.text();
  const body: unknown = text ? JSON.parse(text) : {};

  if (!response.ok) {
    const error = body as { error?: string; message?: string };
    throw new ApiError(
      response.status,
      error.error ?? 'unknown',
      error.message ?? `Request failed (${response.status}).`,
    );
  }
  return body;
}

export async function fetchStatus() {
  return TestStatusResponseSchema.parse(await call('/test/status'));
}

export async function fetchServerTime(): Promise<number> {
  const body = (await call('/test/time')) as { serverTime: number };
  return body.serverTime;
}

export async function registerAttempt() {
  return RegisterResponseSchema.parse(
    await call('/attempt/register', { method: 'POST', body: '{}' }),
  );
}

export async function fetchPaperKey() {
  return KeyResponseSchema.parse(await call('/attempt/key'));
}

export async function syncAttempt(payload: SyncRequest) {
  return SyncResponseSchema.parse(
    await call('/attempt/sync', { method: 'POST', body: JSON.stringify(payload) }),
  );
}

export async function submitAttempt(payload: SubmitRequest) {
  return SubmitResponseSchema.parse(
    await call('/attempt/submit', { method: 'POST', body: JSON.stringify(payload) }),
  );
}

/**
 * The student's own name, for the candidate card on the exam screen.
 *
 * Nothing depends on it: the card falls back to "Candidate" if this fails, and
 * it is never awaited on the path that opens the paper. A name on the screen
 * is worth one cheap request; it is not worth a second of the start instant.
 */
export async function fetchProfile(): Promise<{ name: string | null }> {
  const body = (await call('/profile')) as { name?: string | null };
  return { name: body.name ?? null };
}

/** Last synced state, for a student who had to move to another machine. */
export async function fetchState() {
  return (await call('/attempt/state')) as {
    id: string;
    revision: number;
    status: string;
    answers: Record<string, string>;
    submittedAt: string | null;
    receipt: string | null;
    serverTime: number;
    endsAt: number;
  };
}

/**
 * The encrypted paper comes from the CDN, not the API — it is byte-identical
 * for all 10,000 students, so the origin must never serve it 10,000 times.
 */
export async function downloadPaper(paperUrl: string): Promise<unknown> {
  const response = await fetch(paperUrl, { credentials: 'omit', cache: 'force-cache' });
  if (!response.ok) throw new Error(`Paper download failed (${response.status}).`);
  return response.json();
}
