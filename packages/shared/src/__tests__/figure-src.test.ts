import { describe, expect, it } from 'vitest';
import { figureSrc } from '../content.js';

/**
 * Figures were invisible in the live exam. The stored URL is a path on the
 * API's origin; the clients put it straight into <img src>, so it resolved
 * against the site instead and every diagram 404'd.
 */
describe('figureSrc', () => {
  it('prefixes a stored API path with the client API base', () => {
    expect(figureSrc('/papers/images/abc', '/api')).toBe('/api/papers/images/abc');
  });

  it('returns undefined for a question with no figure', () => {
    expect(figureSrc(null, '/api')).toBeUndefined();
    expect(figureSrc(undefined, '/api')).toBeUndefined();
    expect(figureSrc('', '/api')).toBeUndefined();
  });

  it('leaves an absolute URL alone', () => {
    expect(figureSrc('https://cdn.example.com/f.png', '/api'))
      .toBe('https://cdn.example.com/f.png');
    expect(figureSrc('http://cdn.example.com/f.png', '/api'))
      .toBe('http://cdn.example.com/f.png');
  });

  it('leaves a protocol-relative URL alone', () => {
    // //host/path is absolute to the browser. Prefixing it would point the
    // image at /api//host/path on our own origin.
    expect(figureSrc('//cdn.example.com/f.png', '/api')).toBe('//cdn.example.com/f.png');
  });

  it('does not produce a double slash when the base has a trailing one', () => {
    // '/api/' + '/papers/...' = '/api//papers/...'. A browser reads a leading
    // // as protocol-relative, so this would leave our origin entirely.
    expect(figureSrc('/papers/images/abc', '/api/')).toBe('/api/papers/images/abc');
  });

  it('leaves the path bare when the base is empty', () => {
    // Development, where the client and the API share an origin.
    expect(figureSrc('/papers/images/abc', '')).toBe('/papers/images/abc');
  });

  it('works with an absolute API base', () => {
    expect(figureSrc('/papers/images/abc', 'https://api.jeesociety.in'))
      .toBe('https://api.jeesociety.in/papers/images/abc');
  });
});
