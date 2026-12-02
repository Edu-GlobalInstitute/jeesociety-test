import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { admin as adminQueries, type Pool } from '@jee/db';
import type { Auth, SessionUser } from '../auth.js';
import { resolveSession } from '../auth.js';
import { forbidden, unauthorized } from './errors.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

export function requireUser(auth: Auth): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const user = await resolveSession(auth, req.headers);
    if (!user) return next(unauthorized());
    req.user = user;
    next();
  };
}

/**
 * Admin is a row in `admins`, checked on every request, and the configured
 * address. Sign-in itself is email and password -- there is no second factor.
 *
 * Three properties, each of which was a real gap before:
 *
 *   The admin row is read on every request, never cached in the session cookie,
 *   so revoking access takes effect immediately rather than when a twelve-hour
 *   session happens to expire.
 *
 *   The account must also be `adminEmail`, which comes from configuration
 *   (Env.ADMIN_EMAIL) rather than a constant in the query layer. A row in
 *   `admins` is necessary but not sufficient, so a grant made to the wrong
 *   user cannot administer. The cost of that belt-and-braces is that a grant
 *   to any other address fails as a 403 `not_admin` with nothing to say why,
 *   which is worth knowing when someone reports that the portal refuses them.
 *
 *   Every attempt is logged, including the refusals. An attempt that is turned
 *   away changes nothing and so writes no admin_audit row; without
 *   admin_access_log there would be no trace of someone trying an admin
 *   account repeatedly.
 *
 * Two-factor authentication was removed. The `mfa_required` and `mfa_stale`
 * outcomes are therefore never written by this middleware any more; they stay
 * in the admin_access_log CHECK constraint because the table is append-only
 * and historic rows still carry them.
 */
export function requireAdmin(auth: Auth, pool: Pool, adminEmail: string): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const user = await resolveSession(auth, req.headers);

    const record = (
      outcome: 'granted' | 'no_session' | 'not_admin',
    ) =>
      adminQueries.logAdminAccess(
        {
          userId: user?.id ?? null,
          email: user?.email ?? null,
          outcome,
          path: req.originalUrl?.slice(0, 200) ?? null,
          ip: req.ip ?? null,
          userAgent: req.headers['user-agent'] ?? null,
        },
        pool,
      );

    if (!user) {
      void record('no_session');
      return next(unauthorized());
    }

    const standing = await adminQueries.adminStanding(user.id, adminEmail, pool);
    if (!standing.is_admin) {
      void record('not_admin');
      return next(forbidden('not_admin', 'Admin access is required.'));
    }

    void record('granted');
    req.user = user;
    next();
  };
}

export function currentUser(req: Request): SessionUser {
  if (!req.user) throw unauthorized();
  return req.user;
}
