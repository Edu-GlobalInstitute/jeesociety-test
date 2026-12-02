-- Two-factor authentication removed: admin sign-in is email and password.
--
-- Why: the second factor locked admins out of their own portal far more often
-- than it turned anyone away, and its failure mode was invisible. Better Auth
-- deletes the session at password sign-in and holds the half-finished login
-- entirely in a ten-minute `two_factor` cookie -- so anything that lost that
-- cookie refused a *correct* authenticator code, with no trace in any server
-- log and a screen that blamed the six digits. That is an unacceptable way for
-- the one account that can reach the question bank to fail.
--
-- What protects admin access now, all of it already in place:
--
--   * `admins` is read on EVERY request, never cached in the session cookie,
--     so a revoke takes effect immediately.
--   * The account must also match ADMIN_EMAIL, so a grant to the wrong user
--     cannot administer.
--   * The rate limiter in front of /auth throttles password guessing, and it
--     is now mounted before Better Auth's handler so it actually runs.
--   * Every attempt, including refusals, is written to admin_access_log.
--
-- ---------------------------------------------------------------------------
-- This migration drops almost nothing, deliberately.
-- ---------------------------------------------------------------------------
--
-- `twoFactor` holds TOTP secrets and recovery codes for real accounts. Those
-- are credentials, and the honest thing to do with a credential that is no
-- longer accepted is to destroy it rather than leave it readable in a table
-- nothing checks any more. So that table goes.
--
-- The COLUMNS stay: "user"."twoFactorEnabled", admins.require_2fa and
-- admins.mfa_grace_until. Three reasons, in order of weight:
--
--   1. Dropping a column is the one schema change that cannot be undone by
--      re-running a migration -- the data is gone. These cost a few bytes a
--      row on tables with a handful of rows.
--   2. The event cannot be retried. A migration that drops columns is a
--      migration that can fail halfway against a database holding 5,500
--      students, for no benefit anyone can see.
--   3. If two-factor is ever reinstated, the columns are already there and the
--      change is confined to application code.
--
-- Nothing in the codebase reads them: adminStanding and listAdminAccounts no
-- longer select them, and AdminStandingRow no longer declares them, so a
-- caller that tries to branch on "is 2FA set up" fails to compile rather than
-- silently reading a value that never changes.

/* -------------------------------------------------------------------------- */
/* 1. The credentials                                                         */
/* -------------------------------------------------------------------------- */

-- TOTP shared secrets and recovery codes. No longer consulted by any code
-- path, so keeping them would be storing live credentials for a door that has
-- been removed.
DROP TABLE IF EXISTS "twoFactor";

/* -------------------------------------------------------------------------- */
/* 2. The columns that stay, re-labelled                                      */
/* -------------------------------------------------------------------------- */

-- Left in place (see the header). The comments are updated so that anyone
-- reading the schema is not told these still gate anything -- a stale comment
-- on a security column is worse than no comment.

COMMENT ON COLUMN admins.require_2fa IS
  'UNUSED since 012: two-factor was removed and nothing reads this. Kept so reinstating it is a code change, not a migration.';

COMMENT ON COLUMN admins.mfa_grace_until IS
  'UNUSED since 012: two-factor was removed and nothing reads this. Kept so reinstating it is a code change, not a migration.';

/* -------------------------------------------------------------------------- */
/* 3. The access log keeps its history                                        */
/* -------------------------------------------------------------------------- */

-- admin_access_log.outcome still permits 'mfa_required' and 'mfa_stale'. The
-- table is append-only and holds real refusals recorded under those names
-- while two-factor was enforced; narrowing the CHECK would either reject that
-- history or require rewriting it, and rewriting an append-only audit table to
-- make a constraint tidy is exactly the thing such a table exists to prevent.
--
-- The middleware can no longer produce either value. No change here.
