import { describe, expect, it } from 'vitest';

import { isDownloadShortcut, isTextEntryTarget } from '../src/shortcuts';

const NO_MODIFIERS = { ctrlKey: false, metaKey: false, altKey: false, shiftKey: false };

describe('isTextEntryTarget', () => {
  it('treats the URL and custom size fields as text entry', () => {
    expect(isTextEntryTarget({ tagName: 'INPUT', type: 'text' })).toBe(true);
    expect(isTextEntryTarget({ tagName: 'INPUT', type: 'number' })).toBe(true);
  });

  it('treats an input without a type as text entry', () => {
    expect(isTextEntryTarget({ tagName: 'INPUT', type: '' })).toBe(true);
  });

  it('treats textarea and select as text entry', () => {
    expect(isTextEntryTarget({ tagName: 'TEXTAREA' })).toBe(true);
    expect(isTextEntryTarget({ tagName: 'SELECT' })).toBe(true);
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
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 's', ctrlKey: true })).toBe(true);
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 'S', metaKey: true })).toBe(true);
  });

  it('ignores Ctrl+Shift+S, Alt+S and plain s', () => {
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 'S', ctrlKey: true, shiftKey: true })).toBe(false);
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 's', ctrlKey: true, altKey: true })).toBe(false);
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 's' })).toBe(false);
  });

  it('ignores other keys with Ctrl', () => {
    expect(isDownloadShortcut({ ...NO_MODIFIERS, key: 'v', ctrlKey: true })).toBe(false);
  });
});
