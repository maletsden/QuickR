import { describe, expect, it } from 'vitest';

import { presetStyles } from '../src/presets';
import { buildQrOptions, errorCorrectionFor, exportSizePx, marginPx, minimumSizePx, tryModuleCount } from '../src/qrOptions';
import { DEFAULT_SETTINGS, PRESET_IDS } from '../src/types';

// Byte capacity of version 40 is 2331 at M and 1273 at H.
const LONG_PATH_LENGTH = 3000;
const BETWEEN_H_AND_M_CAPACITY_LENGTH = 1500;

describe('errorCorrectionFor', () => {
  it('uses M without logo', () => {
    expect(errorCorrectionFor(false)).toBe('M');
  });

  it('uses H with logo', () => {
    expect(errorCorrectionFor(true)).toBe('H');
  });
});

describe('tryModuleCount', () => {
  it('returns version 2 size for a 19-byte URL at M', () => {
    expect(tryModuleCount('https://example.com', 'M')).toBe(25);
  });

  it('returns null for a URL longer than any QR version holds', () => {
    expect(tryModuleCount('https://example.com/' + 'a'.repeat(LONG_PATH_LENGTH), 'M')).toBeNull();
  });

  it('fits at M but not at H a URL between both capacities', () => {
    const url = 'https://e.com/' + 'a'.repeat(BETWEEN_H_AND_M_CAPACITY_LENGTH);
    expect(tryModuleCount(url, 'M')).not.toBeNull();
    expect(tryModuleCount(url, 'H')).toBeNull();
  });
});

describe('marginPx', () => {
  it('converts modules to pixels inside the total width', () => {
    expect(marginPx(1000, 25, 4)).toBe(121);
  });

  it('returns zero for zero margin', () => {
    expect(marginPx(1000, 25, 0)).toBe(0);
  });
});

describe('buildQrOptions', () => {
  const options = buildQrOptions(
    {
      data: 'https://x.com',
      settings: { ...DEFAULT_SETTINGS, preset: 'dots', transparentBackground: true },
      logoDataUrl: 'data:image/png;base64,AA',
      logoSize: 0.9,
      // Not the real count of the data: shows the margin uses the count it is given.
      moduleCount: 33,
    },
    512,
    'svg',
  );

  it('forces H error correction with a logo', () => {
    expect(options.qrOptions?.errorCorrectionLevel).toBe('H');
  });

  it('caps the logo size', () => {
    expect(options.imageOptions?.imageSize).toBe(0.5);
  });

  it('applies the preset dot style', () => {
    expect(options.dotsOptions?.type).toBe('dots');
  });

  it('uses a fully transparent background when requested', () => {
    expect(options.backgroundOptions?.color).toBe('rgba(0,0,0,0)');
  });

  it('derives the margin from the given module count', () => {
    expect(options.margin).toBe(marginPx(512, 33, DEFAULT_SETTINGS.marginModules));
  });

  it('passes the draw type through', () => {
    expect(options.type).toBe('svg');
  });
});

describe('presetStyles', () => {
  it('defines a dot style for every preset', () => {
    expect(PRESET_IDS.every((id) => presetStyles(id).dotsType)).toBe(true);
  });
});

describe('minimumSizePx', () => {
  it('needs two pixels per module including the margin', () => {
    expect(minimumSizePx(25, 4)).toBe(66);
  });

  it('needs no margin pixels for zero margin', () => {
    expect(minimumSizePx(25, 0)).toBe(50);
  });
});

describe('exportSizePx', () => {
  it('uses the chosen PNG size when large enough', () => {
    expect(exportSizePx('png', 1024, 200)).toBe(1024);
  });

  it('refuses a PNG size below the minimum', () => {
    expect(exportSizePx('png', 64, 200)).toBeNull();
  });

  it('raises the size to the minimum in SVG mode', () => {
    expect(exportSizePx('svg', 64, 200)).toBe(200);
  });

  it('keeps a larger size in SVG mode', () => {
    expect(exportSizePx('svg', 2048, 200)).toBe(2048);
  });
});
