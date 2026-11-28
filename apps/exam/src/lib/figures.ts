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
    // `no-cors` would give an opaque response that still populates the cache,
    // but these are same-origin, so a normal GET is both simpler and verifiable.
    await fetch(url, { cache: 'force-cache', credentials: 'omit' });
  } catch {
    // Swallowed by design. The <img> will try again when it is rendered.
  }
}

export async function preloadFigures(urls: readonly string[]): Promise<void> {
  if (urls.length === 0) return;

  const queue = [...urls];
  const workers = Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    for (;;) {
      const next = queue.shift();
      if (next === undefined) return;
      await warm(next);
    }
  });

  await Promise.all(workers);
}
