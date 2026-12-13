// Input types where the user types text, so paste and keys must keep their normal behavior.
const TEXT_ENTRY_INPUT_TYPES: readonly string[] = ['text', 'number', 'url', 'search', 'email', 'tel', 'password'];
const SAVE_KEY = 's';
const SAVE_KEY_CODE = 'KeyS';
const LATIN_LETTER_PATTERN = /^[a-z]$/i;

interface FocusTarget
{
  tagName?: string;
  isContentEditable?: boolean;
  type?: string;
}

interface ShortcutKey
{
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

export function isTextEntryTarget(target: FocusTarget | null): boolean
{
  if (target === null)
  {
    return false;
  }
  if (target.isContentEditable === true)
  {
    return true;
  }
  if (target.tagName === 'INPUT')
  {
    return target.type !== undefined && TEXT_ENTRY_INPUT_TYPES.includes(target.type);
  }
  return target.tagName === 'TEXTAREA';
}

// Ctrl+S, or Cmd+S on Apple platforms; Shift or Alt variants are left to the browser.
export function isDownloadShortcut(event: ShortcutKey): boolean
{
  if (event.altKey || event.shiftKey)
  {
    return false;
  }
  if (!event.ctrlKey && !event.metaKey)
  {
    return false;
  }
  // On a non-Latin layout (Cyrillic) the key is not a Latin letter, so match the physical S key instead. A Latin
  // layout that moves S (Dvorak) must follow the typed letter, so the physical key is not checked there.
  if (!LATIN_LETTER_PATTERN.test(event.key))
  {
    return event.code === SAVE_KEY_CODE;
  }
  return event.key.toLowerCase() === SAVE_KEY;
}
