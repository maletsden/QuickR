import { describe, expect, it } from 'vitest';

import { contrastWarnings } from '../src/contrast';
import { COLOR_SWATCHES, SWATCH_BACKGROUND, matchingSwatch } from '../src/swatches';
import { DEFAULT_SETTINGS } from '../src/types';

describe('COLOR_SWATCHES', () => {
  it.each(COLOR_SWATCHES)('$name passes the scan contrast check on white', (swatch) => {
    expect(contrastWarnings(swatch.foreground, SWATCH_BACKGROUND, false)).toEqual([]);
  });

  it.each(COLOR_SWATCHES)('$name is lowercase, as color inputs report it', (swatch) => {
    expect(swatch.foreground).toBe(swatch.foreground.toLowerCase());
  });
});

describe('matchingSwatch', () => {
  it('matches the default colors to Black', () => {
    expect(matchingSwatch(DEFAULT_SETTINGS.foreground, DEFAULT_SETTINGS.background, false)?.name).toBe('Black');
  });

  it('matches case-insensitively', () => {
    expect(matchingSwatch('#4b2fd1', '#FFFFFF', false)?.name).toBe('Violet');
  });

  it('does not match on a non-white or transparent background', () => {
    expect(matchingSwatch('#000000', '#eeeeee', false)).toBeNull();
    expect(matchingSwatch('#000000', '#ffffff', true)).toBeNull();
  });

  it('does not match a custom color', () => {
    expect(matchingSwatch('#123456', '#ffffff', false)).toBeNull();
  });
});
