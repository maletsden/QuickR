import { describe, expect, it } from 'vitest';

import { contrastRatio, contrastWarnings } from '../src/contrast';

describe('contrastRatio', () => {
  it('is 21 for black on white', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1);
  });
});

describe('contrastWarnings', () => {
  it('has no warnings for black on white', () => {
    expect(contrastWarnings('#000000', '#ffffff', false)).toEqual([]);
  });

  it('flags light on dark as inverted', () => {
    expect(contrastWarnings('#ffffff', '#000000', false)).toEqual(['inverted']);
  });

  it('flags light grey on white as low contrast', () => {
    expect(contrastWarnings('#cccccc', '#ffffff', false)).toEqual(['low-contrast']);
  });

  it('evaluates a transparent background as white', () => {
    // White on white: low contrast; equal luminance is not inverted.
    expect(contrastWarnings('#ffffff', '#000000', true)).toEqual(['low-contrast']);
  });
});
