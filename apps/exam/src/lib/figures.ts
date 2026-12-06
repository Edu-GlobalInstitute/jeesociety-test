import { figureSrc } from '@jee/shared';
import { BASE } from './api.js';

/**
 * Figure warming.
 *
 * Figures are served immutable with a year-long max-age (routes/papers.ts), so
 * fetching one here puts it in the HTTP cache and the `<img>` that wants it
 * later costs nothing. The point is the student who loses their connection at
 * minute 150: whatever was warmed at minute 0 is still on their disk.
 *
 * Deliberately modest about it. These run against the same origin the sync
 * requests use, and 10,000 students starting at the same instant is already the
 * sharpest spike this system sees — so figures go a few at a time, after the
 * paper is open and the first sync is away, and every failure is swallowed.
 * A warmed cache is an optimisation; the `<img>` tag is the actual mechanism.
 */

/** Concurrent fetches. Low on purpose — see the note above about the spike. */
const CONCURRENCY = 3;

async function warm(url: string): Promise<void> {
  try {
    // Same origin as the API calls (in production, this site's /api proxy),
    // so a normal GET is both simpler and verifiable than a no-cors fetch.
    await fetch(url, { cache: 'force-cache', credentials: 'omit' });
  } catch {
    // Swallowed by design. The <img> will try again when it is rendered.
  }
}

export async function preloadFigures(urls: readonly string[]): Promise<void> {
  if (urls.length === 0) return;

  // Resolved here, not by the caller: a warm against the raw stored path would
  // fetch this site's 404 page and fail invisibly.
  const queue = urls
    .map((url) => figureSrc(url, BASE))
    .filter((url): url is string => Boolean(url));
  if (queue.length === 0) return;
  const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    for (;;) {
      const next = queue.shift();
      if (next === undefined) return;
      await warm(next);
    }
  });

  await Promise.all(workers);
}
