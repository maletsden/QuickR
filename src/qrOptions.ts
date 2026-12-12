import qrcode from 'qrcode-generator';
import type { DrawType, Options } from 'qr-code-styling';

import { presetStyles } from './presets';
import { LOGO_SIZE_MAX } from './types';
import type { DownloadExtension, ErrorCorrection, QrInput } from './types';

// Type number 0 lets the encoder pick the smallest version that fits.
const AUTO_TYPE_NUMBER = 0;
const TRANSPARENT_COLOR = 'rgba(0,0,0,0)';
// qr-code-styling rounds the module size down to whole pixels; below 2 px it collapses to 0 (blank) or distorts the margin.
const MIN_PX_PER_MODULE = 2;

export function errorCorrectionFor(hasLogo: boolean): ErrorCorrection
{
  // The logo hides modules; H recovers up to 30% of the code.
  return hasLogo ? 'H' : 'M';
}

// Modules per side of the smallest QR version that holds the data, or null when no version does.
export function tryModuleCount(data: string, errorCorrection: ErrorCorrection): number | null
{
  const code = qrcode(AUTO_TYPE_NUMBER, errorCorrection);
  code.addData(data, 'Byte');
  try
  {
    code.make();
  }
  catch
  {
    // The encoder throws when the data exceeds the version 40 capacity.
    return null;
  }
  return code.getModuleCount();
}

// qr-code-styling draws the margin inside `width`, so the module size shrinks as the margin grows.
export function marginPx(widthPx: number, modules: number, marginModules: number): number
{
  return Math.round((widthPx * marginModules) / (modules + (2 * marginModules)));
}

// Smallest image width that still gives every module, quiet zone included, MIN_PX_PER_MODULE pixels.
export function minimumSizePx(modules: number, marginModules: number): number
{
  return MIN_PX_PER_MODULE * (modules + (2 * marginModules));
}

// Pixel width of an exported PNG, or null when the chosen PNG size is too small. In SVG mode the size control is
// hidden, so the PNG (used for Copy) is raised to the minimum instead of refused for a reason the user cannot see.
export function exportSizePx(format: DownloadExtension, sizePx: number, minimumPx: number): number | null
{
  if (format === 'svg')
  {
    return Math.max(sizePx, minimumPx);
  }
  if (sizePx < minimumPx)
  {
    return null;
  }
  return sizePx;
}

export function buildQrOptions(input: QrInput, widthPx: number, type: DrawType): Options
{
  const { settings } = input;
  const errorCorrection = errorCorrectionFor(input.logoDataUrl !== null);
  const styles = presetStyles(settings.preset);
  return {
    type,
    data: input.data,
    width: widthPx,
    height: widthPx,
    margin: marginPx(widthPx, input.moduleCount, settings.marginModules),
    qrOptions: { errorCorrectionLevel: errorCorrection },
    dotsOptions: { type: styles.dotsType, color: settings.foreground },
    cornersSquareOptions: { type: styles.cornersSquareType, color: settings.foreground },
    cornersDotOptions: { type: styles.cornersDotType, color: settings.foreground },
    backgroundOptions: { color: settings.transparentBackground ? TRANSPARENT_COLOR : settings.background },
    image: input.logoDataUrl ?? undefined,
    imageOptions: { imageSize: Math.min(input.logoSize, LOGO_SIZE_MAX), hideBackgroundDots: true, margin: 0 },
  };
}
