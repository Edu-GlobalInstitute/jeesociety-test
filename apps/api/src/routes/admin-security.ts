import express, { Router } from 'express';
import { z } from 'zod';
import { admin, type Pool } from '@jee/db';
import type { Auth } from '../auth.js';
import { currentUser, requireUser } from '../middleware/session.js';
import { forbidden, notFound } from '../middleware/errors.js';
import type { Logger } from '../logger.js';

/**
 * The admin security screen: who holds admin access, and the log of attempts.
 *
 * `GET /admin-security/standing` is mounted on requireUser rather than
 * requireAdmin, and that is the reason this is a separate file. It answers
 * "are you an admin" to an account that may not be one, so the portal can
 * route a signed-in user without first being refused by the gate it is trying
 * to decide about.
 *
 * It returns no secret: whether an account holds admin access is not sensitive
 * to the person it is about.
 *
 * Two-factor authentication was removed; sign-in is email and password. What
 * still protects these routes is that `admins` is read on every request, the
 * account must match ADMIN_EMAIL, and every attempt is logged.
 */
export function adminSecurityRoutes({
  pool,
  auth,
  log,
  adminEmail,
}: {
  pool: Pool;
  auth: Auth;
  log: Logger;
  adminEmail: string;
}): Router {
  const router = Router();
  router.use(express.json({ limit: '16kb' }));
  router.use(requireUser(auth));

  /**
   * What the portal routes on at load: admin or not, 2FA or not, and how long
   * is left to set it up.
   */
  router.get('/standing', async (req, res) => {
    const me = currentUser(req);
    const standing = await admin.adminStanding(me.id, adminEmail, pool);

    /*
     * `allowed` is now the same question as `isAdmin`.
     *
     * It is kept as a separate field rather than removed because the portal
     * routes on it in several places, and collapsing the two would mean
     * touching every one of those call sites to say the same thing. It stops
     * being redundant the moment any further condition on admin access is
     * added.
     */
    res.json({
      isAdmin: standing.is_admin,
      allowed: standing.is_admin,
    });
  });

  /* ---------------------------------------------------------------------- */
  /* Everything below is admin-only, and checked here rather than by         */
  /* requireAdmin so that /standing above stays reachable.                   */
  /* ---------------------------------------------------------------------- */

  /**
   * The full admin check, applied per route.
   *
   * requireAdmin cannot be used as router-level middleware in this file
   * (see the header), so the routes that do need it ask for it explicitly. The
   * duplication is deliberate and small: one call per route is harder to get
   * wrong than a conditional router.
   */
  async function assertFullAdmin(userId: string): Promise<void> {
    const standing = await admin.adminStanding(userId, adminEmail, pool);
    if (!standing.is_admin) {
      throw forbidden('not_admin', 'Admin access is required.');
    }
  }

  /** Who holds admin access, and whether each has a second factor. */
  router.get('/admins', async (req, res) => {
    const me = currentUser(req);
    await assertFullAdmin(me.id);

    const accounts = await admin.listAdminAccounts(pool);
    res.json({
      admins: accounts.map((row) => ({
        userId: row.user_id,
        name: row.name,
        email: row.email,
        note: row.note,
        grantedBy: row.granted_by_email,
        grantedAt: row.created_at.toISOString(),
        isYou: row.user_id === me.id,
      })),
    });
  });

  /**
   * Admin access attempts, including the refused ones.
   *
   * The refusals are the reason this screen exists. A granted request that
   * changed something writes an admin_audit row; a refused one changes nothing
   * and writes nothing, so without this log there is no trace of an account
   * being probed.
   */
  router.get('/access-log', async (req, res) => {
    const me = currentUser(req);
    await assertFullAdmin(me.id);

    const query = z
      .object({
        refusedOnly: z.coerce.boolean().optional(),
        limit: z.coerce.number().int().min(1).max(500).default(100),
      })
      .parse(req.query);

    const entries = await admin.recentAdminAccess(
      { refusedOnly: query.refusedOnly, limit: query.limit },
      pool,
    );

    res.json({
      entries: entries.map((entry) => ({
        id: entry.id,
        email: entry.email,
        outcome: entry.outcome,
        path: entry.path,
        ip: entry.ip,
        userAgent: entry.user_agent,
        at: entry.at.toISOString(),
      })),
    });
  });

  /**
   * POST /admin-security/grant — adds an admin.
   *
   * Granting admin access is the one action that creates more of the privilege
   * being protected, so it is held to the same bar as every other admin-only
   * route here and no lower: the caller must themselves be the configured
   * admin, checked against the database on this request.
   *
   * The grant is written to admin_audit, which is how a grant nobody remembers
   * making is found afterwards.
   */
  const GrantSchema = z.object({
    email: z.string().email(),
    note: z.string().trim().min(2).max(200),
  });

  router.post('/grant', async (req, res) => {
    const me = currentUser(req);
    await assertFullAdmin(me.id);

    const body = GrantSchema.parse(req.body);
    const granted = await admin.grantAdmin(
      { email: body.email, note: body.note, grantedBy: me.id },
      pool,
    );
    if (!granted) {
      throw notFound(
        'no_such_user',
        'No account with that email address. They must sign up on the site first.',
      );
    }

    await admin.logAdminAction(
      {
        adminId: me.id,
        action: 'admin_grant',
        attemptId: null,
        questionId: null,
        before: null,
        after: { email: body.email, userId: granted.user_id },
        reason: body.note,
      },
      pool,
    );

    log.warn({ adminId: me.id, granted: granted.user_id }, 'admin access granted');
    res.json({ ok: true, userId: granted.user_id });
  });

  /**
   * POST /admin-security/revoke — removes an admin.
   *
   * Refuses to remove the last admin, and refuses to remove yourself. Both are
   * ways to lock everyone out of the portal with one request, recoverable only
   * by hand in SQL.
   */
  router.post('/revoke', async (req, res) => {
    const me = currentUser(req);
    await assertFullAdmin(me.id);

    const body = z.object({ userId: z.string().min(1).max(64) }).parse(req.body);

    if (body.userId === me.id) {
      throw forbidden(
        'cannot_revoke_self',
        'You cannot remove your own admin access. Ask another admin to do it.',
      );
    }

    const removed = await admin.revokeAdmin(body.userId, pool);
    if (!removed) {
      throw forbidden(
        'last_admin',
        'That is the only admin account. Removing it would lock everyone out.',
      );
    }

    await admin.logAdminAction(
      {
        adminId: me.id,
        action: 'admin_revoke',
        attemptId: null,
        questionId: null,
        before: { userId: body.userId },
        after: null,
        reason: 'revoked from the security screen',
      },
      pool,
    );

    log.warn({ adminId: me.id, revoked: body.userId }, 'admin access revoked');
    res.json({ ok: true });
  });

  return router;
}
