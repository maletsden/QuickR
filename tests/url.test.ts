import { describe, expect, it } from 'vitest';

import { buildUrl, splitScheme } from '../src/url';

describe('splitScheme', () => {
  it('returns null scheme when input has none', () => {
    expect(splitScheme('example.com/a')).toEqual({ scheme: null, rest: 'example.com/a' });
  });

  it('extracts http scheme', () => {
    expect(splitScheme('http://example.com')).toEqual({ scheme: 'http', rest: 'example.com' });
  });

  it('trims whitespace and matches scheme case-insensitively', () => {
    expect(splitScheme('  HTTPS://Example.com/a ')).toEqual({ scheme: 'https', rest: 'Example.com/a' });
  });

  it('leaves unsupported schemes in rest', () => {
    expect(splitScheme('ftp://x.com')).toEqual({ scheme: null, rest: 'ftp://x.com' });
  });
});

describe('buildUrl', () => {
  it('keeps path, query and fragment', () => {
    expect(buildUrl('https', 'example.com/path?q=1#h')).toBe('https://example.com/path?q=1#h');
  });

  it('trims rest and accepts IP with port', () => {
    expect(buildUrl('http', ' 192.168.1.1:8080 ')).toBe('http://192.168.1.1:8080');
  });

  it('rejects empty rest', () => {
    expect(buildUrl('https', '')).toBeNull();
  });

  it('rejects host with spaces', () => {
    expect(buildUrl('https', 'exa mple.com')).toBeNull();
  });

  it('rejects rest that carries its own scheme', () => {
    expect(buildUrl('https', 'ftp://x.com')).toBeNull();
  });
});
