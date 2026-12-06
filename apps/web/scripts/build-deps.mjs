/**
 * Compiles the workspace packages this app imports, before Next builds.
 *
 * `@jee/shared` resolves through its package.json `exports` to
 * `dist/index.js` and `dist/config.js`. Those are build output: `dist/` is in
 * .gitignore, so a fresh clone does not have them, and nothing in
 * `next build` compiles another workspace package.
 *
 * On a developer's machine that is invisible -- `dist/` is left over from some
 * earlier command and everything resolves. On Cloudflare's builder, which
 * starts from a clean clone every time, the build fails with a wall of
 *
 *     Module not found: Can't resolve '@jee/shared'
 *     Module not found: Can't resolve '@jee/shared/config'
 *
 * naming five application files and not the real cause. The pages are fine;
 * the dependency was simply never built.
 *
 * Doing it here rather than in the Cloudflare build command means the command
 * stays short and the requirement travels with the repository, where it
 * cannot be lost by someone editing a field in a dashboard.
 */

import { spawnSync } from 'node:child_process';
import { access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const webDir = dirname(dirname(fileURLToPath(import.meta.url)));
const workspaceRoot = resolve(webDir, '..', '..');

/*
 * Only what this app actually imports.
 *
 * `@jee/db` is deliberately absent: the web app is a static export and never
 * touches the database. Building it here would add a TypeScript compile to
 * every deploy of the public site for no benefit.
 */
const PACKAGES = [{ name: '@jee/shared', dir: join(workspaceRoot, 'packages', 'shared') }];

for (const pkg of PACKAGES) {
  try {
    await access(pkg.dir);
  } catch {
    console.error(`\n  build-deps: ${pkg.dir} does not exist.\n`);
    process.exit(1);
  }

  console.log(`build-deps: compiling ${pkg.name}`);
  /*
   * `npx tsc -b` rather than `pnpm --filter`: a script run BY pnpm does not
   * reliably have pnpm on PATH. That form failed on Windows with "'pnpm' is
   * not recognized", and Cloudflare invokes pnpm through npx, so it is not on
   * PATH there either.
   *
   * `-b` is a project-reference build: it is incremental, and it builds the
   * package's own dependencies if it ever gains any.
   */
  const result = spawnSync('npx', ['tsc', '-b'], {
    cwd: pkg.dir,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    console.error(`\n  build-deps: compiling ${pkg.name} failed.\n`);
    process.exit(result.status ?? 1);
  }

  /*
   * Verify the entry point the `exports` map promises actually exists.
   *
   * tsc can exit 0 having written nothing where it was expected -- a stale
   * .tsbuildinfo that believes the output is current is the usual way. Next
   * would then fail with the same "Module not found" wall this script exists
   * to prevent, and the log would show a successful compile just above it.
   */
  const entry = join(pkg.dir, 'dist', 'index.js');
  try {
    await access(entry);
  } catch {
    console.error(
      `\n  build-deps: ${pkg.name} compiled but ${entry} is missing.\n`
        + '  Try removing its dist/ and tsconfig.tsbuildinfo, then rebuild.\n',
    );
    process.exit(1);
  }
}

console.log('build-deps: workspace dependencies ready');
