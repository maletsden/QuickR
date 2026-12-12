import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildUrl, splitScheme, toQrData } from '../src/url';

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

describe('toQrData', () => {
  it('encodes non-ASCII host and path as ASCII', () => {
    expect(toQrData('https://münchen.de/путь')).toBe('https://xn--mnchen-3ya.de/%D0%BF%D1%83%D1%82%D1%8C');
  });

  it('keeps an ASCII URL readable', () => {
    expect(toQrData('https://example.com/path?q=1#h')).toBe('https://example.com/path?q=1#h');
  });
});

describe('buildUrl with a lenient URL parser', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rejects a host with spaces even when the parser percent-encodes it', () => {
    // Chromium parses "https://exa mple.com" to hostname "exa%20mple.com" instead of throwing like Node.
    const NodeUrl = URL;
    vi.stubGlobal('URL', class extends NodeUrl {
      constructor(url: string) {
        super(url.replace(' ', ''));
      }

      override get hostname(): string {
        return 'exa%20mple.com';
      }
    });
    expect(buildUrl('https', 'exa mple.com/a')).toBeNull();
  });
});

describe('buildUrl with nested URLs', () => {
  it('accepts a URL in the query', () => {
    expect(buildUrl('https', 'example.com/redirect?to=https://other.com')).toBe('https://example.com/redirect?to=https://other.com');
  });

  it('accepts a URL in the path', () => {
    expect(buildUrl('https', 'web.archive.org/web/2020/https://example.com')).toBe('https://web.archive.org/web/2020/https://example.com');
  });
});
