export type ContrastWarning = 'low-contrast' | 'inverted';

// Below this many scanners fail; stricter than WCAG large-text 3:1 because cameras add blur and glare.
export const MIN_SCAN_CONTRAST_RATIO = 4;

// A transparent code is most often placed on a light page.
const TRANSPARENT_BACKGROUND_ASSUMED = '#ffffff';

// WCAG 2 constants: sRGB linearization and the flare term added to both luminances.
const SRGB_LINEAR_THRESHOLD = 0.03928;
const SRGB_LINEAR_DIVISOR = 12.92;
const SRGB_GAMMA_OFFSET = 0.055;
const SRGB_GAMMA_DIVISOR = 1.055;
const SRGB_GAMMA = 2.4;
const LUMINANCE_RED_WEIGHT = 0.2126;
const LUMINANCE_GREEN_WEIGHT = 0.7152;
const LUMINANCE_BLUE_WEIGHT = 0.0722;
const CONTRAST_FLARE = 0.05;

const HEX_RADIX = 16;
const CHANNEL_MAX = 255;
const RED_OFFSET = 1;
const GREEN_OFFSET = 3;
const BLUE_OFFSET = 5;
const CHANNEL_HEX_DIGITS = 2;

function linearChannel(hex: string, offset: number): number
{
  const value = parseInt(hex.slice(offset, offset + CHANNEL_HEX_DIGITS), HEX_RADIX) / CHANNEL_MAX;
  if (value <= SRGB_LINEAR_THRESHOLD)
  {
    return value / SRGB_LINEAR_DIVISOR;
  }
  return ((value + SRGB_GAMMA_OFFSET) / SRGB_GAMMA_DIVISOR) ** SRGB_GAMMA;
}

// Input is `#rrggbb`.
function relativeLuminance(hex: string): number
{
  return (LUMINANCE_RED_WEIGHT * linearChannel(hex, RED_OFFSET))
    + (LUMINANCE_GREEN_WEIGHT * linearChannel(hex, GREEN_OFFSET))
    + (LUMINANCE_BLUE_WEIGHT * linearChannel(hex, BLUE_OFFSET));
}

export function contrastRatio(foreground: string, background: string): number
{
  const foregroundLuminance = relativeLuminance(foreground);
  const backgroundLuminance = relativeLuminance(background);
  const lighter = Math.max(foregroundLuminance, backgroundLuminance);
  const darker = Math.min(foregroundLuminance, backgroundLuminance);
  return (lighter + CONTRAST_FLARE) / (darker + CONTRAST_FLARE);
}

export function contrastWarnings(foreground: string, background: string, transparentBackground: boolean): ContrastWarning[]
{
  const effectiveBackground = transparentBackground ? TRANSPARENT_BACKGROUND_ASSUMED : background;
  const warnings: ContrastWarning[] = [];
  if (contrastRatio(foreground, effectiveBackground) < MIN_SCAN_CONTRAST_RATIO)
  {
    warnings.push('low-contrast');
  }
  // Many scanners expect dark modules on a light background.
  if (relativeLuminance(foreground) > relativeLuminance(effectiveBackground))
  {
    warnings.push('inverted');
  }
  return warnings;
}
