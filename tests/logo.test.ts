import { describe, expect, it } from 'vitest';

import { loadLogo, validateLogoFile } from '../src/logo';

const SMALL_FILE_BYTES = 1000;
const HUGE_FILE_BYTES = 30 * 1024 * 1024;
const PNG_DATA_URL = 'data:image/png;base64,AA';

describe('validateLogoFile', () => {
  it('accepts a small PNG', () => {
    expect(validateLogoFile({ type: 'image/png', size: SMALL_FILE_BYTES })).toBeNull();
  });

  it('rejects a non-image', () => {
    expect(validateLogoFile({ type: 'application/pdf', size: SMALL_FILE_BYTES })).toMatch(/image/i);
  });

  it('rejects a file over 5 MiB', () => {
    expect(validateLogoFile({ type: 'image/jpeg', size: HUGE_FILE_BYTES })).toMatch(/5 MiB/);
  });
});

describe('loadLogo', () => {
  const pngFile = { type: 'image/png', size: SMALL_FILE_BYTES } as File;
  const read = async () => PNG_DATA_URL;

  it('returns the data URL of a decodable image', async () => {
    expect(await loadLogo(pngFile, read, async () => {})).toEqual({ dataUrl: PNG_DATA_URL });
  });

  it('rejects a file whose type passes but content does not decode', async () => {
    const decode = async () => { throw new Error('decode failed'); };
    expect(await loadLogo(pngFile, read, decode)).toEqual({ error: 'Logo could not be read as an image.' });
  });

  it('rejects an unreadable file', async () => {
    const failingRead = async (): Promise<string> => { throw new Error('read failed'); };
    expect(await loadLogo(pngFile, failingRead, async () => {})).toEqual({ error: 'Logo could not be read as an image.' });
  });

  it('returns the validation error without reading', async () => {
    const pdfFile = { type: 'application/pdf', size: SMALL_FILE_BYTES } as File;
    expect(await loadLogo(pdfFile, read, async () => {})).toEqual({ error: 'Logo must be a PNG, JPEG, SVG, WebP or GIF image.' });
  });
});
