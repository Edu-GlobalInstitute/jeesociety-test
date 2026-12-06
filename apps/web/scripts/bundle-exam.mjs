/**
 * Copies the built exam app into the web app's static export, at out/exam.
 *
 * The exam client and the public site are served from ONE origin and one
 * Cloudflare Pages project. That is not a packaging convenience, it is what
 * makes sign-in work: the session is a cookie issued SameSite=Lax, so a
 * student who signed in on the site only carries it to the exam while both
 * are the same site. A separate host would have to be a subdomain of
 * jeesociety.in to qualify, and a *.pages.dev preview URL never would --
 * the student would sign in, reach the lobby, and be bounced back to a site
 * they are already signed in to, with nothing in any log to say why.
 *
 * Run after `next build`, which empties out/ and would otherwise delete this.
 *
 * Node's own fs is used rather than `cp -r` or `xcopy` because this runs on a
 * developer's Windows machine and on Cloudflare's Linux builder, and a build
 * step that works in only one of those is a build step that breaks on the day
 * nobody can debug it.
 */

import { access, cp, mkdir, readFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const webDir = dirname(dirname(fileURLToPath(import.meta.url)));
const examDist = resolve(webDir, '..', 'exam', 'dist');
const target = join(webDir, 'out', 'exam');

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/*
 * Build the exam app here rather than chaining `pnpm --filter` in the npm
 * script.
 *
 * A script run BY pnpm does not reliably have pnpm itself on PATH -- on this
 * Windows machine the chained form failed with "'pnpm' is not recognized",
 * and Cloudflare's builder invokes pnpm through npx, so the binary is not on
 * PATH there either. Spawning the workspace's own vite and tsc avoids
 * depending on how the outer build was launched.
 */
const examDir = resolve(webDir, '..', 'exam');

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: examDir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    console.error(`\n  bundle-exam: \`${command} ${args.join(' ')}\` failed.\n`);
    process.exit(result.status ?? 1);
  }
}

console.log('bundle-exam: building the exam client');
// Same two steps as the exam package's own `build` script, kept in step with
// it: type-check the project references, then bundle.
run('npx', ['tsc', '-b']);
run('npx', ['vite', 'build']);

if (!(await exists(examDist))) {
  console.error(`\n  bundle-exam: the exam build produced no ${examDist}.\n`);
  process.exit(1);
}

/*
 * The entry document has to be there, and its asset URLs have to be prefixed
 * with /exam. A dist built with the default base emits absolute /assets/...
 * paths, which resolve against the site root -- where only Next's /_next
 * lives. The page would load and every script would 404, which looks like a
 * blank screen rather than a build mistake. Cheaper to catch here.
 */
const entry = join(examDist, 'index.html');
if (!(await exists(entry))) {
  console.error(`\n  bundle-exam: no index.html in ${examDist}.\n`);
  process.exit(1);
}

const html = await readFile(entry, 'utf8');
if (!/(?:src|href)="\/exam\//.test(html)) {
  console.error(
    '\n  bundle-exam: the exam build is not based at /exam/.\n'
      + '  Its index.html references assets at the site root, which will 404\n'
      + '  once it is served from /exam. Check `base` in apps/exam/vite.config.ts\n'
      + '  (or an overriding VITE_BASE) and rebuild.\n',
  );
  process.exit(1);
}

await mkdir(target, { recursive: true });
await cp(examDist, target, { recursive: true });

const copied = await readdir(target);
console.log(`bundle-exam: copied ${copied.length} entries to out/exam`);
