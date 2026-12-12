import { afterEach, describe, expect, it } from 'vitest';

import { SETTINGS_STORAGE_KEY, loadSettings, openStorage, resetSettings, saveSettings } from '../src/settings';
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

  it('returns defaults without storage', () => {
    expect(loadSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it('does not throw when storage access fails', () => {
    expect(() => loadSettings({ getItem: () => { throw new Error('denied'); } })).not.toThrow();
  });

  it('defaults a missing format to png', () => {
    const stored = JSON.stringify({ ...DEFAULT_SETTINGS, format: undefined, preset: 'dots' });
    expect(loadSettings(fakeStorage({ [SETTINGS_STORAGE_KEY]: stored }))).toEqual({ ...DEFAULT_SETTINGS, preset: 'dots' });
  });

  it('rejects an unknown format', () => {
    const stored = JSON.stringify({ format: 'gif' });
    expect(loadSettings(fakeStorage({ [SETTINGS_STORAGE_KEY]: stored })).format).toBe('png');
  });

  it('round-trips svg format', () => {
    const settings: QrSettings = { ...DEFAULT_SETTINGS, format: 'svg' };
    const storage = fakeStorage({});
    saveSettings(storage, settings);
    expect(loadSettings(storage)).toEqual(settings);
  });
});

describe('resetSettings', () => {
  it('restores defaults but keeps the scheme', () => {
    const current: QrSettings = { ...DEFAULT_SETTINGS, preset: 'classy', format: 'svg', sizePx: 256, scheme: 'http' };
    expect(resetSettings(current)).toEqual({ ...DEFAULT_SETTINGS, scheme: 'http' });
  });
});

describe('saveSettings', () => {
  it('round-trips through loadSettings', () => {
    const settings: QrSettings = { ...DEFAULT_SETTINGS, preset: 'rounded', sizePx: 2048, scheme: 'http' };
    const storage = fakeStorage({});
    saveSettings(storage, settings);
    expect(loadSettings(storage)).toEqual(settings);
  });

  it('does nothing without storage', () => {
    expect(() => saveSettings(null, DEFAULT_SETTINGS)).not.toThrow();
  });

  it('does not throw when storage is full', () => {
    expect(() => saveSettings({ setItem: () => { throw new Error('quota'); } }, DEFAULT_SETTINGS)).not.toThrow();
  });
});

describe('openStorage', () => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

  afterEach(() => {
    if (originalDescriptor === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
      return;
    }
    Object.defineProperty(globalThis, 'localStorage', originalDescriptor);
  });

  function stubLocalStorage(get: () => Storage): void {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get });
  }

  it('returns localStorage when it is available', () => {
    const storage = fakeStorage({}) as Storage;
    stubLocalStorage(() => storage);
    expect(openStorage()).toBe(storage);
  });

  it('returns null when reading localStorage throws', () => {
    // Chromium with cookies blocked and sandboxed iframes throw SecurityError on the property access itself.
    stubLocalStorage(() => { throw new DOMException('denied', 'SecurityError'); });
    expect(openStorage()).toBeNull();
  });
});
