import {
  DEFAULT_SETTINGS,
  DOWNLOAD_EXTENSIONS,
  MARGIN_MODULES_MAX,
  MARGIN_MODULES_MIN,
  PRESET_IDS,
  SCHEMES,
  SIZE_PX_MAX,
  SIZE_PX_MIN,
} from './types';
import type { DownloadExtension, PresetId, QrSettings, Scheme } from './types';

export const SETTINGS_STORAGE_KEY = 'qr-generator.settings';

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

function isColor(value: unknown): value is string
{
  return typeof value === 'string' && HEX_COLOR_PATTERN.test(value);
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number
{
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

export function isPresetId(value: unknown): value is PresetId
{
  return (PRESET_IDS as readonly unknown[]).includes(value);
}

function isScheme(value: unknown): value is Scheme
{
  return (SCHEMES as readonly unknown[]).includes(value);
}

function isDownloadExtension(value: unknown): value is DownloadExtension
{
  return (DOWNLOAD_EXTENSIONS as readonly unknown[]).includes(value);
}

// Each field falls back to its default on its own, so one stale field does not reset the rest.
function sanitizeSettings(stored: Record<string, unknown>): QrSettings
{
  return {
    preset: isPresetId(stored.preset) ? stored.preset : DEFAULT_SETTINGS.preset,
    foreground: isColor(stored.foreground) ? stored.foreground : DEFAULT_SETTINGS.foreground,
    background: isColor(stored.background) ? stored.background : DEFAULT_SETTINGS.background,
    transparentBackground: typeof stored.transparentBackground === 'boolean'
      ? stored.transparentBackground
      : DEFAULT_SETTINGS.transparentBackground,
    marginModules: isIntegerInRange(stored.marginModules, MARGIN_MODULES_MIN, MARGIN_MODULES_MAX)
      ? stored.marginModules
      : DEFAULT_SETTINGS.marginModules,
    sizePx: isIntegerInRange(stored.sizePx, SIZE_PX_MIN, SIZE_PX_MAX) ? stored.sizePx : DEFAULT_SETTINGS.sizePx,
    scheme: isScheme(stored.scheme) ? stored.scheme : DEFAULT_SETTINGS.scheme,
    format: isDownloadExtension(stored.format) ? stored.format : DEFAULT_SETTINGS.format,
  };
}

// The scheme is part of the encoded link, so a reset must not silently turn http:// into https://.
export function resetSettings(current: QrSettings): QrSettings
{
  return { ...DEFAULT_SETTINGS, scheme: current.scheme };
}

// Reading window.localStorage itself throws SecurityError when cookies are blocked or in a sandboxed iframe.
export function openStorage(): Storage | null
{
  try
  {
    return globalThis.localStorage;
  }
  catch
  {
    return null;
  }
}

// Without storage the page still works; settings just are not remembered.
export function loadSettings(storage: Pick<Storage, 'getItem'> | null): QrSettings
{
  if (storage === null)
  {
    return { ...DEFAULT_SETTINGS };
  }
  let parsed: unknown;
  try
  {
    const raw = storage.getItem(SETTINGS_STORAGE_KEY);
    if (raw === null)
    {
      return { ...DEFAULT_SETTINGS };
    }
    parsed = JSON.parse(raw);
  }
  catch
  {
    // Storage can be blocked (privacy mode) or hold corrupt JSON; settings are a convenience, so use defaults.
    return { ...DEFAULT_SETTINGS };
  }
  if (typeof parsed !== 'object' || parsed === null)
  {
    return { ...DEFAULT_SETTINGS };
  }
  return sanitizeSettings(parsed as Record<string, unknown>);
}

export function saveSettings(storage: Pick<Storage, 'setItem'> | null, settings: QrSettings): void
{
  if (storage === null)
  {
    return;
  }
  try
  {
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  }
  catch
  {
    // Quota or privacy-mode failures only lose persistence; the page keeps working.
  }
}
