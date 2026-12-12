import { PRESET_IDS } from './presets';
import {
  DEFAULT_SETTINGS,
  MARGIN_MODULES_MAX,
  MARGIN_MODULES_MIN,
  SIZE_PX_MAX,
  SIZE_PX_MIN,
} from './types';
import type { PresetId, QrSettings, Scheme } from './types';

export const SETTINGS_STORAGE_KEY = 'qr-generator.settings';

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const SCHEMES: readonly Scheme[] = ['https', 'http'];

function isColor(value: unknown): value is string
{
  return typeof value === 'string' && HEX_COLOR_PATTERN.test(value);
}

function isIntegerInRange(value: unknown, min: number, max: number): value is number
{
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

function isPresetId(value: unknown): value is PresetId
{
  return PRESET_IDS.includes(value as PresetId);
}

function isScheme(value: unknown): value is Scheme
{
  return SCHEMES.includes(value as Scheme);
}

// Each field falls back to its default on its own, so one stale field does not reset the rest.
function validate(stored: Record<string, unknown>): QrSettings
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
  };
}

export function loadSettings(storage: Pick<Storage, 'getItem'>): QrSettings
{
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
  return validate(parsed as Record<string, unknown>);
}

export function saveSettings(storage: Pick<Storage, 'setItem'>, settings: QrSettings): void
{
  try
  {
    storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  }
  catch
  {
    // Quota or privacy-mode failures only lose persistence; the page keeps working.
  }
}
