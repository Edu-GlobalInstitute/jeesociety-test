'use client';

import { useEffect, useState } from 'react';
import '../auth.css';
import { api, ApiError } from '../../lib/api';
import { getProfile, nextStepFor } from '../../lib/auth';

/**
 * Completes Better Auth's sign-in challenge. No session exists yet at this
 * point: password sign-in returned `{ twoFactorRedirect: true }` and set a
 * short-lived challenge cookie instead of a session, which is what makes a
 * stolen admin password insufficient on its own.
 *
 * That cookie is the thing this screen lives and dies by. It lasts ten
 * minutes, and once it is gone Better Auth answers 401 to a *correct* code --
 * so the one thing this page must not do is report every 401 as a bad code.
 * It used to, and the result was an admin reading "That code was not accepted"
 * while holding a perfectly good authenticator, with no hint that the real
 * problem was an expired challenge and the fix was to enter the password
 * again.
 */

/** What Better Auth allows the challenge. Shown as a countdown. */
const CHALLENGE_SECONDS = 10 * 60;

interface Standing {
  isAdmin: boolean;
  allowed: boolean;
}

/** Admins land in the portal; a student goes wherever their profile says. */
async function destinationAfterVerify(): Promise<string> {
  const requested = new URLSearchParams(window.location.search).get('next');
  const safeNext =
    requested && requested.startsWith('/') && !requested.startsWith('//')
      ? requested
      : null;

  const profile = await getProfile();

  /*
   * An admin who has not finished 2FA setup must not be sent to a page that
   * requireAdmin will refuse -- that is a redirect loop: /admin bounces to
   * /admin/login, which sees a session, checks standing and bounces back.
   * Asking for standing here sends them to the security screen instead, which
   * is the one admin page reachable while 2FA is still outstanding.
   */
  if (safeNext && safeNext.startsWith('/admin')) {
    try {
      const standing = await api<Standing>('/admin-security/standing');
      if (!standing.isAdmin) return nextStepFor(profile);
      return standing.allowed ? safeNext : '/admin/security';
    } catch {
      // Standing is unreachable; the requested page is admin-gated and will
      // say so itself, which beats stranding them on this screen.
      return safeNext;
    }
  }

  return safeNext ?? nextStepFor(profile);
}

export default function TwoFactorPage() {
  const [code, setCode] = useState('');
  const [useBackup, setUseBackup] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const [busy, setBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(CHALLENGE_SECONDS);

  /*
   * A visible countdown on the challenge.
   *
   * Without it the ten-minute window is invisible: the screen looks identical
   * at second 1 and second 601, and only a refused correct code tells the
   * difference. Showing the time left turns "my code is being rejected" into
   * "my sign-in expired", which is a different and fixable thing.
   */
  useEffect(() => {
    if (expired) return;
    const started = Date.now();
    const tick = window.setInterval(() => {
      const left = CHALLENGE_SECONDS - Math.floor((Date.now() - started) / 1000);
      if (left <= 0) {
        setSecondsLeft(0);
        setExpired(true);
        setError(null);
        window.clearInterval(tick);
      } else {
        setSecondsLeft(left);
      }
    }, 1000);
    return () => window.clearInterval(tick);
  }, [expired]);

  /*
   * Digits only for TOTP; recovery codes are alphanumeric and ten characters.
   *
   * The old gate required exactly six digits for *both* modes, so a recovery
   * code could never satisfy it and the Verify button stayed disabled -- the
   * "use a recovery code" link led to a form that could not be submitted.
   */
  const normalised = useBackup
    ? code.trim().replace(/\s+/g, '')
    : code.replace(/\D/g, '');
  const ready = useBackup ? normalised.length >= 8 : normalised.length === 6;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || busy || expired) return;
    setBusy(true);
    setError(null);
    try {
      await api(
        useBackup
          ? '/auth/two-factor/verify-backup-code'
          : '/auth/two-factor/verify-totp',
        { method: 'POST', body: JSON.stringify({ code: normalised }) },
      );
      window.location.href = await destinationAfterVerify();
      return;
    } catch (caught) {
      setBusy(false);
      setCode('');

      /*
       * A 401 here has two quite different causes, and Better Auth separates
       * them only in the message text -- both arrive as UNAUTHORIZED:
       *
       *   "invalid two factor cookie"          the challenge is gone (expired
       *                                        cookie, a different browser, or
       *                                        a reload after ten minutes)
       *   "invalid two factor authentication"  the code really was wrong
       *
       * So the test has to be the word "cookie", not "two factor" -- that
       * appears in both, and matching it would announce an expired sign-in to
       * someone who simply fat-fingered a digit. The old page made the
       * opposite mistake and called both of them a bad code, which is what
       * left an admin retrying a correct authenticator against a challenge
       * that no longer existed.
       */
      if (caught instanceof ApiError) {
        const reason = `${caught.code ?? ''} ${caught.message}`.toLowerCase();
        const challengeGone =
          reason.includes('cookie')
          || reason.includes('expired')
          || reason.includes('session');

        if (caught.status === 401 && challengeGone) {
          setExpired(true);
          return;
        }
        if (caught.status === 401) {
          setError(
            useBackup
              ? 'That recovery code was not accepted. Each code works only once, so try another unused one.'
              : 'That code was not accepted. Authenticator codes change every 30 seconds, so enter '
                + 'the one showing right now. If it keeps failing, check that your phone clock is '
                + 'set automatically — a clock a minute out is the usual cause.',
          );
          return;
        }
        if (caught.status === 429) {
          setError('Too many attempts from this network. Wait a minute, then try again.');
          return;
        }
        setError(caught.message);
        return;
      }
      setError(caught instanceof Error ? caught.message : 'Could not verify that code.');
    }
  }

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  /*
   * The expired state is its own screen, not a red line above a form that
   * cannot work. Leaving the inputs up invites a third and fourth correct
   * code into a challenge that no longer exists.
   */
  if (expired) {
    return (
      <main className="auth">
        <div className="auth__card">
          <p className="auth__eyebrow">JEEsociety · Security check</p>
          <h1 className="auth__title">Your sign-in expired</h1>
          <p className="msg msg--warn" role="alert">
            The two-factor step has to be finished within ten minutes of entering your
            password, and that window has closed. Your authenticator code will not be
            accepted now — there is nothing wrong with the code or with your app.
          </p>
          <p className="auth__sub">
            Enter your password again and you will come straight back here.
          </p>
          <a className="btn btn--mark auth__submit" href="/admin/login">
            Back to admin sign in
          </a>
          <p className="auth__fine"><a href="/login">Student sign in</a></p>
        </div>
      </main>
    );
  }

  return (
    <main className="auth">
      <div className="auth__card">
        <p className="auth__eyebrow">JEEsociety · Security check</p>
        <h1 className="auth__title">Verify it’s you</h1>
        <p className="auth__sub">
          {useBackup
            ? 'Enter one of your unused recovery codes to finish signing in.'
            : 'Enter the six-digit code from your authenticator app to finish signing in.'}
        </p>

        {error ? <p className="msg msg--bad" role="alert">{error}</p> : null}

        <form onSubmit={submit} noValidate>
          <label className="field">
            <span>{useBackup ? 'Recovery code' : 'Authenticator code'}</span>
            <input
              className={`inp auth__otp${useBackup ? ' auth__otp--backup' : ''}`}
              /*
               * type="text" with a numeric inputMode, never type="number": a
               * number input drops a leading zero, so a TOTP code beginning
               * with 0 arrives five digits long and is refused as wrong when
               * the admin typed it correctly.
               */
              type="text"
              inputMode={useBackup ? 'text' : 'numeric'}
              pattern={useBackup ? undefined : '[0-9]*'}
              autoComplete="one-time-code"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={useBackup ? 32 : 6}
              aria-describedby="tf-hint"
              autoFocus
              required
              value={code}
              /*
               * Cleaning on change covers pasting too, because React fires
               * change for a paste -- so a code pasted with a trailing space
               * or a non-breaking space still arrives clean, and there is no
               * separate paste handler to keep in step with this one.
               */
              onChange={(event) => {
                const raw = event.target.value;
                setCode(
                  useBackup
                    ? raw.replace(/[^A-Za-z0-9-]/g, '').slice(0, 32)
                    : raw.replace(/\D/g, '').slice(0, 6),
                );
                setError(null);
              }}
            />
          </label>

          <p className="auth__fine" id="tf-hint">
            {useBackup
              ? 'Recovery codes are the ten-character codes saved when two-factor was set up.'
              : `Time left to finish signing in: ${minutes}:${seconds}`}
          </p>

          <button
            className="btn btn--mark auth__submit"
            type="submit"
            disabled={busy || !ready}
          >
            {busy ? 'Checking…' : 'Verify and sign in'}
          </button>
        </form>

        <p className="auth__fine">
          <button
            type="button"
            className="link-button"
            onClick={() => {
              setUseBackup((value) => !value);
              setCode('');
              setError(null);
            }}
          >
            {useBackup ? 'Use an authenticator code' : 'Lost your phone? Use a recovery code'}
          </button>
        </p>
        <p className="auth__fine"><a href="/admin/login">Return to admin sign in</a></p>
      </div>
    </main>
  );
}
