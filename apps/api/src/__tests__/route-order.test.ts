import { describe, expect, it } from 'vitest';
import type { Pool } from '@jee/db';
import { pino } from 'pino';
import type { Router } from 'express';
import { adminCrmRoutes } from '../routes/admin-crm.js';
import { adminTestRoutes, paperBaseUnusable, paperUrlFor } from '../routes/admin-tests.js';
import { adminSecurityRoutes } from '../routes/admin-security.js';
import { adminCouponRoutes } from '../routes/admin-coupons.js';
import { adminRoutes } from '../routes/admin.js';
import type { Auth } from '../auth.js';

/**
 * Route ordering, checked as a property of each router rather than over HTTP.
 *
 * This exists because of a real bug. Express matches routes in registration
 * order, and "/leads/bulk" fits the "/leads/:userId" pattern — so with the
 * parameterised route declared first, every bulk request was swallowed by the
 * single-lead handler with userId = "bulk". "Remove from CRM" answered "No such
 * active CRM lead.", and the bulk stage and owner edits silently wrote nothing
 * at all, which is worse: the UI reported success.
 *
 * Only paths of the same depth collide. "/tests/:testId/questions" does not
 * shadow "/tests/:testId/questions/bulk", because a two-segment pattern cannot
 * match a three-segment path — verified against Express rather than assumed.
 * So the rule below compares segment by segment and only within equal lengths.
 *
 * Needs no database. Each router is built, never called, and its stack is read,
 * so this runs in CI with no Postgres and still guards the thing that broke.
 */

/** The layer shape Express exposes on router.stack. */
interface RouteLayer {
  route?: {
    path: string;
    methods: Record<string, boolean>;
  };
}

interface Registered {
  path: string;
  method: string;
  index: number;
}

const stub = {
  pool: {} as Pool,
  auth: {} as Auth,
  log: pino({ level: 'silent' }),
};

/** Every router that registers a parameterised path. */
const ROUTERS: { name: string; build: () => Router }[] = [
  { name: 'admin-crm', build: () => adminCrmRoutes(stub) },
  { name: 'admin-tests', build: () => adminTestRoutes(stub) },
  { name: 'admin-security', build: () => adminSecurityRoutes(stub) },
  { name: 'admin-coupons', build: () => adminCouponRoutes(stub) },
  { name: 'admin', build: () => adminRoutes(stub) },
];

function routesOf(router: Router): Registered[] {
  const stack = (router as unknown as { stack: RouteLayer[] }).stack;
  const routes: Registered[] = [];
  stack.forEach((layer, index) => {
    if (!layer.route) return;
    for (const method of Object.keys(layer.route.methods)) {
      routes.push({ path: layer.route.path, method, index });
    }
  });
  return routes;
}

const segments = (path: string) => path.split('/').filter(Boolean);

/**
 * Whether `pattern` would match a request for `literal` — same depth, and every
 * segment either identical or a `:param` in the pattern.
 */
function wouldShadow(pattern: string, literal: string): boolean {
  const a = segments(pattern);
  const b = segments(literal);
  if (a.length !== b.length) return false;
  if (!a.some((part) => part.startsWith(':'))) return false;
  return a.every((part, i) => part.startsWith(':') || part === b[i]);
}

describe('route registration order', () => {
  /**
   * The general rule, applied to every router: a literal path must never be
   * registered after a parameterised path that would swallow it.
   */
  it.each(ROUTERS)('$name registers literal paths before the patterns that match them', ({ build }) => {
    const routes = routesOf(build());
    const problems: string[] = [];

    for (const literal of routes) {
      if (segments(literal.path).some((part) => part.startsWith(':'))) continue;

      for (const pattern of routes) {
        if (pattern.method !== literal.method) continue;
        if (!wouldShadow(pattern.path, literal.path)) continue;
        if (pattern.index < literal.index) {
          problems.push(
            `${literal.method.toUpperCase()} ${literal.path} is unreachable: `
              + `${pattern.path} is registered before it and matches the same request`,
          );
        }
      }
    }

    expect(problems).toEqual([]);
  });

  /**
   * The specific regression, kept as its own case so a failure names it
   * directly. Both verbs: DELETE surfaced as a visible error, POST failed
   * silently.
   */
  it.each([
    ['post', '/leads/bulk', '/leads/:userId'],
    ['delete', '/leads/bulk', '/leads/:userId'],
  ])('%s %s comes before %s', (method, literal, parameterised) => {
    const routes = routesOf(adminCrmRoutes(stub));
    const bulk = routes.find((r) => r.path === literal && r.method === method);
    const single = routes.find((r) => r.path === parameterised && r.method === method);

    expect(bulk, `${method.toUpperCase()} ${literal} is not registered`).toBeDefined();
    expect(single, `${method.toUpperCase()} ${parameterised} is not registered`).toBeDefined();
    expect(bulk!.index).toBeLessThan(single!.index);
  });
});

/**
 * Where the paper is fetched from.
 *
 * The exam client fetches `tests.paper_url` verbatim — `downloadPaper` in
 * apps/exam/src/lib/api.ts does `fetch(paperUrl)` with no base — so a bare path
 * resolves against the client's own origin. With the client on its own host and
 * the API reachable only under `/api`, that is a 404 in the lobby for every
 * student, found at the one moment it cannot be fixed. It was exactly that,
 * live, until PUBLIC_PAPER_BASE existed.
 */
describe('the published paper URL', () => {
  const DIGEST = '4cbec63ffd2cf41d9a0e7b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e';

  it('is absolute when a base is configured', () => {
    expect(paperUrlFor('https://test.jeesociety.in/api', 1, DIGEST)).toBe(
      'https://test.jeesociety.in/api/papers/test-1-4cbec63ffd2c.json',
    );
  });

  it('stays a bare path when no base is set, for local development', () => {
    expect(paperUrlFor('', 1, DIGEST)).toBe('/papers/test-1-4cbec63ffd2c.json');
  });

  it('carries the digest so a re-launch cannot be served from a stale cache', () => {
    const other = paperUrlFor('', 1, 'ffffffffffffffff0000000000000000');
    expect(other).not.toBe(paperUrlFor('', 1, DIGEST));
    // Twelve hex characters of it, enough to never collide across relaunches.
    expect(other).toContain('ffffffffffff');
  });

  it('keeps the test id, so two tests never share a URL', () => {
    expect(paperUrlFor('', 2, DIGEST)).toBe('/papers/test-2-4cbec63ffd2c.json');
  });
});

/*
 * The launch refuses rather than publishing a URL students cannot fetch.
 *
 * PUBLIC_PAPER_BASE is sync: false in render.yaml -- set by hand, per service,
 * and therefore able to go missing. On 6 Dec 2026 it did, on a live paper, and
 * nothing anywhere said so: the launch returned success, the admin screen read
 * live, and the paper sat at a path that answered 404 to every student. The
 * clock makes it worse than a broken download, because the client takes the
 * key (which stamps the deadline) before it fetches the paper, so a student
 * loses their one attempt and three hours to a page that never loads.
 *
 * An admin who meets this as an error at launch can fix it in a minute.
 */
describe('launching without a paper base', () => {
  it('is refused in production, where a bare path 404s for students', () => {
    expect(paperBaseUnusable('', true)).toBe(true);
    // Whitespace is not a base either -- env vars acquire it.
    expect(paperBaseUnusable('   ', true)).toBe(true);
  });

  it('is allowed in development, where client and API share an origin', () => {
    expect(paperBaseUnusable('', false)).toBe(false);
  });

  it('never fires once a base is configured', () => {
    expect(paperBaseUnusable('https://test.jeesociety.in/api', true)).toBe(false);
    expect(paperBaseUnusable('https://test.jeesociety.in/api', false)).toBe(false);
  });
});
