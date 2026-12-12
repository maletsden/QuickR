export const SCHEMES = ['https', 'http'] as const;
export type Scheme = (typeof SCHEMES)[number];

export const PRESET_IDS = ['classic', 'rounded', 'dots', 'classy'] as const;
export type PresetId = (typeof PRESET_IDS)[number];

export const DOWNLOAD_EXTENSIONS = ['png', 'svg'] as const;
export type DownloadExtension = (typeof DOWNLOAD_EXTENSIONS)[number];

export type ErrorCorrection = 'M' | 'H';

export interface QrSettings
{
  preset: PresetId;
  foreground: string;
  background: string;
  transparentBackground: boolean;
  marginModules: number;
  sizePx: number;
  scheme: Scheme;
  format: DownloadExtension;
}

export interface QrInput
{
  data: string;
  settings: QrSettings;
  logoDataUrl: string | null;
  // Fraction of the code width (0..LOGO_SIZE_MAX); qr-code-styling's imageSize coefficient.
  logoSize: number;
  // Modules per side for data at the error correction the logo implies; the margin is sized from it.
  moduleCount: number;
}

export const MARGIN_MODULES_MIN = 0;
export const MARGIN_MODULES_MAX = 8;
export const SIZE_PX_MIN = 64;
export const SIZE_PX_MAX = 4096;
export const SIZE_PRESETS_PX: readonly number[] = [256, 512, 1024, 2048];
// Linear coefficient: 0.5 of the width covers 25% of the code area, the most H error correction tolerates safely.
export const LOGO_SIZE_MAX = 0.5;
export const LOGO_SIZE_MIN = 0.1;
export const LOGO_SIZE_STEP = 0.05;
export const LOGO_SIZE_DEFAULT = 0.3;

export const DEFAULT_SETTINGS: QrSettings = {
  preset: 'classic',
  foreground: '#000000',
  background: '#ffffff',
  transparentBackground: false,
  // 4 modules is the quiet zone the QR spec requires.
  marginModules: 4,
  sizePx: 1024,
  scheme: 'https',
  format: 'png',
};
