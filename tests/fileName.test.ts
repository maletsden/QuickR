import { describe, expect, it } from 'vitest';

import { fileName } from '../src/fileName';

describe('fileName', () => {
  it('uses the hostname', () => {
    expect(fileName('https://example.com/a?b', 'png')).toBe('qr-example.com.png');
  });

  it('drops the port of an IP host', () => {
    expect(fileName('http://192.168.1.1:8080/x', 'svg')).toBe('qr-192.168.1.1.svg');
  });

  it('uses punycode for IDN hosts', () => {
    expect(fileName('https://münchen.de', 'png')).toBe('qr-xn--mnchen-3ya.de.png');
  });

  it('accepts localhost', () => {
    expect(fileName('http://localhost', 'png')).toBe('qr-localhost.png');
  });

  it('falls back when the URL does not parse', () => {
    expect(fileName('not a url', 'png')).toBe('qr.png');
  });

  it('replaces characters outside the safe set', () => {
    expect(fileName('http://[::1]/', 'png')).toBe('qr----1-.png');
  });
});
