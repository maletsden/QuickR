export interface ColorSwatch
{
  name: string;
  foreground: string;
}

// Lowercase, as color inputs report their value. Dark code colors that all pass the scan contrast check on SWATCH_BACKGROUND.
export const COLOR_SWATCHES: readonly ColorSwatch[] = [
  { name: 'Black', foreground: '#000000' },
  { name: 'Violet', foreground: '#4b2fd1' },
  { name: 'Forest', foreground: '#0b5d3b' },
  { name: 'Crimson', foreground: '#9b1c1c' },
  { name: 'Navy', foreground: '#1b2a4a' },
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
  return COLOR_SWATCHES.find((swatch) => swatch.foreground === foregroundLower) ?? null;
}
