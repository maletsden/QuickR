import { describe, expect, it } from 'vitest';

import { fileBaseName } from '../src/fileName';

describe('fileBaseName', () => {
  it('uses the hostname', () => {
    expect(fileBaseName('https://example.com/a?b')).toBe('qr-example.com');
  });

  it('drops the port of an IP host', () => {
    expect(fileBaseName('http://192.168.1.1:8080/x')).toBe('qr-192.168.1.1');
  });

  it('uses punycode for IDN hosts', () => {
    expect(fileBaseName('https://münchen.de')).toBe('qr-xn--mnchen-3ya.de');
  });

  it('accepts localhost', () => {
    expect(fileBaseName('http://localhost')).toBe('qr-localhost');
  });

  it('falls back when the URL does not parse', () => {
    expect(fileBaseName('not a url')).toBe('qr');
  });

  it('replaces characters outside the safe set', () => {
    expect(fileBaseName('http://[::1]/')).toBe('qr----1-');
  });
});
