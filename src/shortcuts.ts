// Input types where the user types text, so paste and keys must keep their normal behavior.
const TEXT_ENTRY_INPUT_TYPES: readonly string[] = ['', 'text', 'number', 'url', 'search', 'email', 'tel', 'password'];
const TEXT_ENTRY_TAGS: readonly string[] = ['TEXTAREA', 'SELECT'];
const SAVE_KEY = 's';

interface FocusTarget
{
  tagName?: string;
  isContentEditable?: boolean;
  type?: string;
}

interface ShortcutKey
{
  key: string;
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
    return TEXT_ENTRY_INPUT_TYPES.includes((target.type ?? '').toLowerCase());
  }
  return TEXT_ENTRY_TAGS.includes(target.tagName ?? '');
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
  return event.key.toLowerCase() === SAVE_KEY;
}
