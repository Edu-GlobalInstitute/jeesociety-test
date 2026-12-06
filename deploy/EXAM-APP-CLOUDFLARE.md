# The exam client on Cloudflare Pages

The exam client is served from the public site at **`/exam`**, not from a
domain of its own. One Cloudflare Pages project (`jee-web`) builds and serves
both.

That is not a packaging convenience. It is what makes sign-in work.

---

## Why one origin

The session is a cookie. The API issues it `SameSite=Lax`, and the exam client
calls the API with `credentials: 'include'` — so the browser sends it only
when the exam client and the site are the same site.

| Exam client at | Cookie sent? | Result |
| --- | --- | --- |
| `test.jeesociety.in/exam` | **yes** | works |
| `exam.jeesociety.in` | yes (subdomain) | works, but needs a second CORS entry, DNS and a certificate |
| `jee-exam.pages.dev` | **no** | **every student locked out** |

The third row is the trap. Pages hands every project a `*.pages.dev` URL and
it is the obvious thing to test on. On this project a student there signs in
successfully, and the very next request arrives with no cookie: the app reads
the 401 as "not signed in" and bounces them to the site they are *already*
signed in to. Nothing in any log says a cookie was never sent.

Serving from `/exam` removes the whole class of failure — no second origin, no
CORS entry, no certificate, and no Safari-specific cookie behaviour to get
wrong.

> Loosening the cookie to `SameSite=None` would also "fix" `pages.dev`, and is
> the wrong trade: Safari's ITP declines to store such cookies in some
> configurations, and it reopens the CSRF exposure Lax closes. See the comment
> in `apps/api/src/auth.ts`.

---

## What a student does

1. Signs in at `test.jeesociety.in`
2. Lands on `/register`, which shows the test with its window, their own
   duration, and an **Open the test** button
3. The button goes to `/exam` — same origin, cookie travels, no second sign-in
4. The lobby checks the device, they press begin, their clock starts

All of that already exists in the code. The only thing this setup changes is
where the button points.

---

## How the build works

`apps/web`'s `build` script runs `next build`, then
`scripts/bundle-exam.mjs`, which builds the exam client and copies it into
`out/exam/`.

```
apps/web/out/
├── index.html              the site
├── register/               the dashboard, with "Open the test"
├── _next/                  Next's assets
├── _redirects              SPA rule for /exam/*
└── exam/
    ├── index.html          the exam client
    └── assets/             its assets, referenced as /exam/assets/...
```

Three details that each fail quietly if changed:

- **`base: '/exam/'`** in `apps/exam/vite.config.ts`. Without it Vite emits
  `/assets/...`, which resolves against the site root where only `/_next`
  lives — the page loads and every script 404s, which looks like a blank
  screen rather than a build mistake. `bundle-exam.mjs` checks for this and
  fails the build rather than shipping it.
- **`/exam/* → /exam/index.html 200`** in `apps/web/public/_redirects`.
  Cloudflare reads `_redirects` from the build output root only, so the exam's
  own copy (which lands at `out/exam/_redirects`) is ignored. This is what
  lets a student survive a reload mid-paper: without it the CDN answers 404,
  the app never boots, and the resume-from-IndexedDB path never runs.
- **`bundle-exam.mjs` spawns `npx tsc -b && npx vite build`** rather than
  chaining `pnpm --filter`. A script run *by* pnpm does not reliably have pnpm
  on PATH — that form failed on Windows, and Cloudflare invokes pnpm through
  npx, so it is not on PATH there either.

---

## Cloudflare settings

Only the `jee-web` project. **There is no `jee-exam` project** — if one exists
from an earlier attempt, delete it so nobody deploys to a URL that cannot work.

| Field | Value |
| --- | --- |
| Project name | `jee-web` |
| Production branch | `main` |
| Framework preset | **None** |
| Build command | `npx --yes pnpm@9.15.4 install --frozen-lockfile && npx --yes pnpm@9.15.4 --filter @jee/web build` |
| Build output directory | `apps/web/out` |
| Root directory | *(blank — the repo root)* |

Root directory must stay blank: this is a pnpm workspace and the build needs
the root for `@jee/shared` to resolve. Preset must be None, or Cloudflare
substitutes its own guess at the output directory.

### Environment variables (Production)

| Variable | Value |
| --- | --- |
| `NODE_VERSION` | `20` |
| `VITE_WEB_URL` | `https://test.jeesociety.in` |

**Leave `VITE_API_URL` unset.** This table used to carry
`VITE_API_URL = https://api.jeesociety.in`, which is the two-domain setup and
the cookie bug: the session cookie is host-only and `SameSite=Lax`, so a call
to another host arrives without it and every student is told to sign in while
already signed in. A production build now defaults the base to `/api` and
refuses a cross-origin value outright (`apps/exam/src/lib/api.ts`), so the
variable can only do harm — and a stale one in the dashboard survives the
repository being right.

**Leave `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_EXAM_URL` unset.** A production
build defaults them to `/api` and `/exam`, and refuses a cross-origin value
with a warning in the build log — a variable left over from the two-domain
setup would otherwise silently reinstate the cookie bug, and the difference
would live between the repository and the running site.

`VITE_*` variables are baked in at build time and are public. Changing one
does nothing until a redeploy, and a secret in one ships to the browser.

---

## Verify, in this order

Each step isolates one layer; the later ones cannot be diagnosed if an earlier
one is broken.

**1. The exam client is served.**
```
curl -sI https://test.jeesociety.in/exam | head -3
```
Expect `200` and `content-type: text/html`.

**2. Its assets resolve.** Take a path from the HTML and request it:
```
curl -s https://test.jeesociety.in/exam | grep -o 'src="[^"]*"'
curl -sI https://test.jeesociety.in/exam/assets/<the-file>.js | head -2
```
Expect `200` and `javascript`. A 404 here means the `base` is wrong.

**3. Deep links boot the SPA** — what a reload mid-paper does:
```
curl -sI https://test.jeesociety.in/exam/anything | head -2
```
Expect `200`, not `404`.

**4. The site still works** — the exam must not have shadowed it:
```
curl -sI https://test.jeesociety.in/register/ | head -2
```

**5. A real student, in a real browser.** Sign in, open the dashboard, click
**Open the test**. You should reach the lobby without signing in again. Open
DevTools → Network first and confirm the `Cookie` header is present on
`/api/test/status`.

Do step 5 in **Safari as well as Chrome**. Safari is strictest about cookies
and is where this project's cookie problems have surfaced twice.

---

## Before students arrive

- [ ] `pnpm migrate` has run against Neon — the API reads
      `attempts.deadline_at` and 500s on every attempt route until migration
      013 is applied
- [ ] `jee-api` redeployed, with `CORS_ORIGINS` containing
      `https://test.jeesociety.in` (no trailing slash)
- [ ] `jee-worker` running, not crash-looping — it finalises a student whose
      own clock runs out, which on a multi-day window is not a post-event job
- [ ] The test row is `status = 'live'` with a paper published — run
      `deploy/diagnose-paper-access.sql`
- [ ] You have published a **last start time**, not just a closing time: a
      student beginning later than `ends_at − duration_minutes` is clipped at
      the window close and gets less than the full paper

---

## Failures and what they mean

| What you see | Cause |
| --- | --- |
| `/exam` loads blank, console 404s on JS | `base` is not `/exam/` — rebuild |
| 404 on refresh mid-exam | `_redirects` missing from `apps/web/public/` |
| Build fails, `@jee/shared` not found | Root directory is set; clear it |
| Build fails: "not based at /exam/" | The guard in `bundle-exam.mjs` did its job — check `VITE_BASE` |
| Signed in on the site, signed out in the exam | The exam is being served from another origin — check the button's target |
| Works in Chrome, not Safari | Same cause. Safari enforces what the others are lenient about |
| Changed a variable, nothing happened | `VITE_*`/`NEXT_PUBLIC_*` are baked in at build time; redeploy |
