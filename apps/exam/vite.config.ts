import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  /*
   * Served from /exam on the public site, not from a domain of its own.
   *
   * The exam app and the public site share one origin deliberately. The
   * session is a cookie issued SameSite=Lax, so a separate host would only
   * receive it while both were subdomains of jeesociety.in -- and never on a
   * *.pages.dev preview URL. Same origin removes that whole class of failure:
   * a student who signs in on the site is signed in here, with no CORS entry,
   * no second certificate and no Safari-specific cookie behaviour to get
   * wrong.
   *
   * This must match where the files are copied in the web build (out/exam)
   * and NEXT_PUBLIC_EXAM_URL. Without it Vite emits absolute /assets/... URLs
   * which resolve against the site root, where only Next's /_next lives -- so
   * the page loads and every script 404s.
   *
   * Overridable for a standalone deployment: VITE_BASE=/ pnpm --filter
   * @jee/exam build.
   */
  base: process.env.VITE_BASE ?? '/exam/',
  build: {
    // No source maps in production. The answer key never reaches the client by
    // any route, and a source map is one of the routes people forget about.
    sourcemap: false,
    target: 'es2020',
    rollupOptions: {
      output: {
        // A content-hashed, long-cacheable bundle: 10,000 students load this
        // inside a 30-minute window and every one of them must hit the CDN.
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  server: { port: 5173 },
});
