import { describe, expect, it } from 'vitest';

import { isSameStatus, previewStatus } from '../src/status';
import type { StatusInput } from '../src/status';

const base: StatusInput = {
  urlState: 'ok',
  hasLogo: false,
  logoError: null,
  contrast: [],
  scheme: 'https',
  pngTooSmallMinimumPx: null,
  copyError: null,
};

const INVERTED_TEXT = 'Light code on a dark background. Some scanners cannot read inverted codes.';
const HTTP_TEXT = 'Some phones warn before opening http:// links.';
const SCANNABLE = { tone: 'ok', text: '✓ Scannable' };

describe('previewStatus', () => {
  it('shows only Scannable for a clean code', () => {
    expect(previewStatus(base)).toEqual({ emptyText: null, badges: [SCANNABLE] });
  });

  it('shows the start text when empty', () => {
    expect(previewStatus({ ...base, urlState: 'empty' })).toEqual({ emptyText: 'Paste a link to start', badges: [] });
  });

  it('shows the invalid URL text', () => {
    expect(previewStatus({ ...base, urlState: 'invalid' })).toEqual({ emptyText: 'Enter a valid URL.', badges: [] });
  });

  it('keeps a logo error badge while the URL is empty', () => {
    expect(previewStatus({ ...base, urlState: 'empty', logoError: 'Logo must be 5 MiB or smaller.' }).badges)
      .toEqual([{ tone: 'warning', text: 'Logo must be 5 MiB or smaller.' }]);
  });

  it('names the logo in the too-long text', () => {
    expect(previewStatus({ ...base, urlState: 'too-long', hasLogo: true }).emptyText).toBe('URL too long for a QR code with a logo.');
    expect(previewStatus({ ...base, urlState: 'too-long' }).emptyText).toBe('URL too long for a QR code.');
  });

  it('hides code warnings while there is no code', () => {
    const status = previewStatus({ ...base, urlState: 'invalid', contrast: ['inverted'], scheme: 'http', copyError: 'x' });
    expect(status.badges).toEqual([]);
  });

  it('drops Scannable on a contrast warning', () => {
    expect(previewStatus({ ...base, contrast: ['inverted'] }).badges).toEqual([{ tone: 'warning', text: INVERTED_TEXT }]);
  });

  it('keeps Scannable with the http note and PNG size warning', () => {
    expect(previewStatus({ ...base, scheme: 'http', pngTooSmallMinimumPx: 210 }).badges).toEqual([
      SCANNABLE,
      { tone: 'warning', text: 'PNG size too small for this URL. Use at least 210 px.' },
      { tone: 'warning', text: HTTP_TEXT },
    ]);
  });

  it('puts the logo error before code warnings', () => {
    expect(previewStatus({ ...base, logoError: 'bad logo', contrast: ['inverted'] }).badges).toEqual([
      { tone: 'warning', text: 'bad logo' },
      { tone: 'warning', text: INVERTED_TEXT },
    ]);
  });

  it('adds the copy error last', () => {
    const badges = previewStatus({ ...base, scheme: 'http', copyError: 'Could not copy image. Use Download instead.' }).badges;
    expect(badges[badges.length - 1]).toEqual({ tone: 'warning', text: 'Could not copy image. Use Download instead.' });
  });
});

describe('isSameStatus', () => {
  const scannable = previewStatus(base);

  it('treats statuses with equal text and badges as the same', () => {
    expect(isSameStatus(scannable, previewStatus(base))).toBe(true);
  });

  it('sees a changed badge, an extra badge and a changed empty text', () => {
    expect(isSameStatus(scannable, previewStatus({ ...base, contrast: ['inverted'] }))).toBe(false);
    expect(isSameStatus(scannable, previewStatus({ ...base, scheme: 'http' }))).toBe(false);
    expect(isSameStatus(previewStatus({ ...base, urlState: 'empty' }), previewStatus({ ...base, urlState: 'invalid' }))).toBe(false);
  });
});
