import { describe, expect, it } from 'vitest';

import { isDownloadShortcut, isTextEntryTarget } from '../src/shortcuts';

const NO_MODIFIERS = { ctrlKey: false, metaKey: false, altKey: false, shiftKey: false };

describe('isTextEntryTarget', () => {
  it('treats the URL and custom size fields as text entry', () => {
    expect(isTextEntryTarget({ tagName: 'INPUT', type: 'text' })).toBe(true);
    expect(isTextEntryTarget({ tagName: 'INPUT', type: 'number' })).toBe(true);
  });

  it('treats textarea as text entry', () => {
    expect(isTextEntryTarget({ tagName: 'TEXTAREA' })).toBe(true);
  });

  it('does not treat a select as text entry, so paste fills the URL while the scheme list is focused', () => {
    expect(isTextEntryTarget({ tagName: 'SELECT' })).toBe(false);
  });

  it('does not treat radios, sliders or buttons as text entry', () => {
    expect(isTextEntryTarget({ tagName: 'INPUT', type: 'radio' })).toBe(false);
    expect(isTextEntryTarget({ tagName: 'INPUT', type: 'range' })).toBe(false);
    expect(isTextEntryTarget({ tagName: 'BUTTON' })).toBe(false);
    expect(isTextEntryTarget(null)).toBe(false);
  });

  it('treats contenteditable as text entry', () => {
    expect(isTextEntryTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true);
  });
});

describe('isDownloadShortcut', () => {
  it('detects Ctrl+S and Cmd+S', () => {
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 's', code: 'KeyS', ctrlKey: true })).toBe(true);
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 'S', code: 'KeyS', metaKey: true })).toBe(true);
  });

  it('detects Ctrl+S on a non-Latin layout by the physical key', () => {
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 'ы', code: 'KeyS', ctrlKey: true })).toBe(true);
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 'і', code: 'KeyS', ctrlKey: true })).toBe(true);
  });

  it('follows the typed letter on a Latin layout where S is elsewhere', () => {
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 'o', code: 'KeyS', ctrlKey: true })).toBe(false);
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 's', code: 'Semicolon', ctrlKey: true })).toBe(true);
  });

  it('ignores Ctrl+Shift+S, Alt+S and plain s', () => {
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 'S', code: 'KeyS', ctrlKey: true, shiftKey: true })).toBe(false);
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 's', code: 'KeyS', ctrlKey: true, altKey: true })).toBe(false);
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 's', code: 'KeyS' })).toBe(false);
  });

  it('ignores other keys with Ctrl', () => {
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 'v', code: 'KeyV', ctrlKey: true })).toBe(false);
  });
});
