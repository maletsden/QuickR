export interface ColorSwatch
{
  name: string;
  foreground: string;
}

// Dark code colors that all pass the scan contrast check on SWATCH_BACKGROUND.
export const COLOR_SWATCHES: readonly ColorSwatch[] = [
  { name: 'Black', foreground: '#000000' },
  { name: 'Violet', foreground: '#4B2FD1' },
  { name: 'Forest', foreground: '#0B5D3B' },
  { name: 'Crimson', foreground: '#9B1C1C' },
  { name: 'Navy', foreground: '#1B2A4A' },
];

export const SWATCH_BACKGROUND = '#ffffff';

// The swatch the current colors equal, or null when they were picked by hand.
export function matchingSwatch(foreground: string, background: string, transparentBackground: boolean): ColorSwatch | null
{
  if (transparentBackground || background.toLowerCase() !== SWATCH_BACKGROUND)
  {
    return null;
  }
  const foregroundLower = foreground.toLowerCase();
  return COLOR_SWATCHES.find((swatch) => swatch.foreground.toLowerCase() === foregroundLower) ?? null;
}
