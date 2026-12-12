import type { CornerDotType, CornerSquareType, DotType } from 'qr-code-styling';

import type { PresetId } from './types';

interface PresetStyles
{
  dotsType: DotType;
  cornersSquareType: CornerSquareType;
  cornersDotType: CornerDotType;
}

const PRESETS: Record<PresetId, PresetStyles> = {
  classic: { dotsType: 'square', cornersSquareType: 'square', cornersDotType: 'square' },
  rounded: { dotsType: 'rounded', cornersSquareType: 'extra-rounded', cornersDotType: 'dot' },
  dots: { dotsType: 'dots', cornersSquareType: 'dot', cornersDotType: 'dot' },
  classy: { dotsType: 'classy-rounded', cornersSquareType: 'extra-rounded', cornersDotType: 'square' },
};

export function presetStyles(id: PresetId): PresetStyles
{
  return PRESETS[id];
}
