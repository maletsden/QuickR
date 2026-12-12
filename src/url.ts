import type { Scheme } from './types';

const SCHEME_PATTERN = /^(https?):\/\//i;
const SCHEME_SEPARATOR = '://';
// Any scheme at the start of the rest, e.g. "ftp://"; nested URLs later in the path or query stay allowed.
const LEADING_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:\/\//i;
// Host and port: everything before the path, query or fragment.
const AUTHORITY_PATTERN = /^[^/?#]*/;
const WHITESPACE_PATTERN = /\s/;

export interface SplitUrl
{
  scheme: Scheme | null;
  rest: string;
}

export function splitScheme(input: string): SplitUrl
{
  const trimmed = input.trim();
  const match = SCHEME_PATTERN.exec(trimmed);
  if (match === null)
  {
    return { scheme: null, rest: trimmed };
  }
  const scheme = match[1].toLowerCase() as Scheme;
  return { scheme, rest: trimmed.slice(match[0].length) };
}

export function buildUrl(scheme: Scheme, rest: string): string | null
{
  const trimmedRest = rest.trim();
  // A second scheme (e.g. "ftp://x.com") would parse as host "ftp" with a "//" path; reject it.
  if (trimmedRest === '' || LEADING_SCHEME_PATTERN.test(trimmedRest))
  {
    return null;
  }
  // Checked on the raw text: Chromium percent-encodes spaces in the host instead of rejecting them.
  const authority = AUTHORITY_PATTERN.exec(trimmedRest)?.[0] ?? '';
  if (WHITESPACE_PATTERN.test(authority))
  {
    return null;
  }
  const candidate = `${scheme}${SCHEME_SEPARATOR}${trimmedRest}`;
  let parsed: URL;
  try
  {
    parsed = new URL(candidate);
  }
  catch
  {
    return null;
  }
  if (parsed.hostname === '')
  {
    return null;
  }
  return candidate;
}

// qr-code-styling encodes each character as one byte (Latin-1), so non-ASCII text would be garbled.
// URL.href punycodes the host and percent-encodes the rest, which every scanner decodes back.
// Caller passes a URL accepted by buildUrl.
export function toQrData(url: string): string
{
  return new URL(url).href;
}
