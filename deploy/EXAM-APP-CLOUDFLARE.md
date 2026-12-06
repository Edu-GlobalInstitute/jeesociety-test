# Deploying the exam app to Cloudflare Pages

The exam app (`apps/exam`) is the test interface itself: the lobby, the paper,
the timer and the answer sync. It is a static Vite + React SPA, so Pages serves
files and nothing runs on a server here.

**Read §1 before doing anything.** The custom domain is not cosmetic on this
project — get it wrong and students sign in, reach the lobby, and are thrown
out with no visible reason.

---

## 1. The one decision that matters: the domain

The session is a cookie. The API issues it `SameSite=Lax`, and the exam app
calls the API with `credentials: 'include'`, so **the browser only sends that
cookie when the exam app and the API are on the same registrable domain.**

| Exam app origin | API origin | Cookie sent? | Result |
| --- | --- | --- | --- |
| `exam.jeesociety.in` | `api.jeesociety.in` | **yes** | works |
| `exam.jeesociety.in` | `test.jeesociety.in/api` | **yes** | works |
| `jee-exam.pages.dev` | `api.jeesociety.in` | **no** | **every student locked out** |

`jee-exam.pages.dev` and `jeesociety.in` are different registrable domains, so
a Lax cookie is not sent between them. Pages gives every project a
`*.pages.dev` URL automatically and it is tempting to test on it. On this
project that URL **cannot work for a signed-in student** and the failure looks
like a server fault rather than a configuration one: `GET /test/status` returns
401, the app decides the student is signed out, and sends them to the public
site to log in again — where they already are logged in.

So: **add the custom domain before you tell a single student the link.** The
`*.pages.dev` URL is useful only for checking that the page renders.

> Why Lax and not None: `SameSite=None` would permit any origin, including
> `pages.dev`, but Safari's ITP declines to store such cookies in some
> configurations and it reopens the CSRF exposure Lax closes. The project moved
> to Lax deliberately (see the comment in `apps/api/src/auth.ts`). Matching the
> domains is the correct fix, not loosening the cookie.

---

## 2. Create the Pages project

Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** →
**Connect to Git** → pick `Edu-GlobalInstitute/jeesociety-test`.

Then set, exactly:

| Field | Value |
| --- | --- |
| Project name | `jee-exam` |
| Production branch | `main` |
| Framework preset | **None** |
| Build command | `npx --yes pnpm@9.15.4 install --frozen-lockfile && npx --yes pnpm@9.15.4 --filter @jee/exam build` |
| Build output directory | `apps/exam/dist` |
| Root directory | *(leave blank — the repo root)* |

Three of these are easy to get wrong:

- **Root directory stays blank.** This is a pnpm workspace; the build has to run
  from the repo root so `@jee/shared` resolves. Setting it to `apps/exam`
  breaks the install.
- **Framework preset is None.** Picking Vite makes Cloudflare guess its own
  build command and output directory, and it guesses `dist` at the repo root,
  which does not exist.
- **`--frozen-lockfile`** makes a drifted lockfile a build failure instead of a
  silent version change on the machine that serves your exam.

---

## 3. Environment variables

Settings → **Environment variables** → **Production**. Add both:

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | `https://api.jeesociety.in` |
| `VITE_WEB_URL` | `https://test.jeesociety.in` |
| `NODE_VERSION` | `20` |

`VITE_API_URL` is where the exam app sends every request. `VITE_WEB_URL` is
where it sends a student who is not signed in, and where "back to your
registration" points.

Two things about Vite variables that differ from a server:

1. **They are baked into the JavaScript at build time**, not read at runtime.
   Changing one in the dashboard does nothing until you redeploy.
2. **They are public.** Anything named `VITE_*` ships to the browser in plain
   text. Never put a secret in one.

If you leave them unset the app falls back to `http://localhost:3000` and
`http://localhost:3001`, which on a deployed site means every request fails
with a connection error.

---

## 4. Custom domain

Pages → `jee-exam` → **Custom domains** → **Set up a domain** →
`exam.jeesociety.in`.

Cloudflare adds the DNS record itself if `jeesociety.in` is on your account.
Wait for the certificate to be issued (usually a minute or two, occasionally
fifteen) before testing — an HTTPS error here is normally just TLS not ready
yet, not a misconfiguration.

---

## 5. Let the API accept the new origin

This is a change on **Render**, not Cloudflare, and the exam app does not work
without it. The API refuses credentialed requests from any origin not in its
allowlist.

Render → `jee-api` → **Environment** → edit `CORS_ORIGINS` so it contains both
origins, comma-separated, **no trailing slashes and no spaces**:

```
https://test.jeesociety.in,https://exam.jeesociety.in
```

Also set, if it is not already:

```
NEXT_PUBLIC_EXAM_URL=https://exam.jeesociety.in
```

Then **Manual Deploy** on `jee-api`. `CORS_ORIGINS` is read at boot, so the
variable alone changes nothing until the service restarts.

A mismatch here fails in a specific and recognisable way: the browser console
says *"No 'Access-Control-Allow-Origin' header is present"*, and the exam app
shows a connection error. A trailing slash is the usual cause —
`https://exam.jeesociety.in/` does not match `https://exam.jeesociety.in`.

---

## 6. Deploy

The first deploy starts on its own when you create the project. After that,
pushing to `main` triggers one — but **confirm that is actually happening**: an
earlier deploy on this account was recorded as *"Manually deployed by you via
Dashboard"*, which means auto-deploy may be off. If so, use
**Deployments → Create deployment** after each push.

---

## 7. Verify, in this order

Do not skip to the student test. Each of these isolates one layer, and the
later ones are impossible to diagnose if an earlier one is broken.

**7a. The page is served.**
```
curl -sI https://exam.jeesociety.in/ | head -3
```
Expect `HTTP/2 200` and `content-type: text/html`.

**7b. Deep links boot the SPA.** This is what a refresh mid-exam does.
```
curl -sI https://exam.jeesociety.in/some/deep/path | head -3
```
Expect `200`, not `404`. If it 404s, `apps/exam/public/_redirects` did not make
it into `dist/` — check the build log.

**7c. The API answers the exam's origin.**
```
curl -sI -H "Origin: https://exam.jeesociety.in" https://api.jeesociety.in/health | grep -i access-control-allow
```
Expect `access-control-allow-origin: https://exam.jeesociety.in` and
`access-control-allow-credentials: true`. Nothing back means §5 is not done or
the API has not restarted.

**7d. A real student, in a real browser.** Sign in on
`https://test.jeesociety.in`, then open `https://exam.jeesociety.in`. You
should reach the lobby, not a sign-in redirect. **Open DevTools → Network
before you start**, and on the `/test/status` request check that the
**Cookie** header is present. If it is missing, §1 is wrong — the domains do
not match.

Do this last check on **Safari as well as Chrome**. Safari is strictest about
cookies and is where this project's cookie problems have surfaced first.

---

## 8. Before students arrive

- [ ] `pnpm migrate` has run against Neon — the API reads `attempts.deadline_at`
      and returns 500 on every attempt route until migration 013 is applied
- [ ] `jee-api` redeployed after the `CORS_ORIGINS` change
- [ ] `jee-worker` is running, not crash-looping — it finalises a student whose
      own clock runs out, which on a multi-day window is not a post-event job
- [ ] The test row is `status = 'live'` with a paper published
      (run `deploy/diagnose-paper-access.sql`)
- [ ] You have published a **last start time**, not just a closing time: a
      student starting later than `ends_at − duration_minutes` is clipped at
      the window close and gets less than the full paper

---

## Failures and what they actually mean

| What you see | Cause |
| --- | --- |
| Build fails, `@jee/shared` not found | Root directory is set; clear it |
| Build fails on install | Framework preset is not None, or `--frozen-lockfile` hit a drifted lockfile |
| Page loads, every request fails | `VITE_API_URL` unset — it is calling `localhost:3000` |
| 404 on refresh mid-exam | `_redirects` missing from `apps/exam/public/` |
| "No Access-Control-Allow-Origin" | `CORS_ORIGINS` missing the exam origin, has a trailing slash, or the API was not redeployed |
| Signed in on the site, signed out in the exam | **The domains do not match** — see §1. Almost always `*.pages.dev` |
| Works in Chrome, not Safari | Also §1. Safari enforces cookie rules the others are lenient about |
| Changed a variable, nothing happened | `VITE_*` is baked in at build time; redeploy |
