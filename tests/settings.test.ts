import { describe, expect, it } from 'vitest';

import { SETTINGS_STORAGE_KEY, loadSettings, saveSettings } from '../src/settings';
import { DEFAULT_SETTINGS } from '../src/types';
import type { QrSettings } from '../src/types';

function fakeStorage(initial: Record<string, string>): Pick<Storage, 'getItem' | 'setItem'>
{
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
  };
}

describe('loadSettings', () => {
  it('returns defaults when nothing is stored', () => {
    expect(loadSettings(fakeStorage({}))).toEqual(DEFAULT_SETTINGS);
  });

  it('returns defaults for invalid JSON', () => {
    expect(loadSettings(fakeStorage({ [SETTINGS_STORAGE_KEY]: '{not json' }))).toEqual(DEFAULT_SETTINGS);
  });

  it('replaces only invalid fields with defaults', () => {
    const stored = JSON.stringify({ preset: 'bogus', marginModules: 99, foreground: '#123456' });
    expect(loadSettings(fakeStorage({ [SETTINGS_STORAGE_KEY]: stored }))).toEqual({ ...DEFAULT_SETTINGS, foreground: '#123456' });
  });

  it('rejects non-integer and wrongly typed values', () => {
    const stored = JSON.stringify({ sizePx: 100.5, transparentBackground: 'yes', scheme: 'ftp', background: 'red' });
    expect(loadSettings(fakeStorage({ [SETTINGS_STORAGE_KEY]: stored }))).toEqual(DEFAULT_SETTINGS);
  });

  it('returns defaults for a stored non-object', () => {
    expect(loadSettings(fakeStorage({ [SETTINGS_STORAGE_KEY]: 'null' }))).toEqual(DEFAULT_SETTINGS);
  });

  it('does not throw when storage access fails', () => {
    expect(() => loadSettings({ getItem: () => { throw new Error('denied'); } })).not.toThrow();
  });
});

describe('saveSettings', () => {
  it('round-trips through loadSettings', () => {
    const settings: QrSettings = { ...DEFAULT_SETTINGS, preset: 'rounded', sizePx: 2048, scheme: 'http' };
    const storage = fakeStorage({});
    saveSettings(storage, settings);
    expect(loadSettings(storage)).toEqual(settings);
  });

  it('does not throw when storage is full', () => {
    expect(() => saveSettings({ setItem: () => { throw new Error('quota'); } }, DEFAULT_SETTINGS)).not.toThrow();
  });
});
