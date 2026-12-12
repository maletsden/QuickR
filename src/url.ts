import type { Scheme } from './types';

const SCHEME_PATTERN = /^(https?):\/\//i;
const SCHEME_SEPARATOR = '://';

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
  if (trimmedRest === '' || trimmedRest.includes(SCHEME_SEPARATOR))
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
  if (parsed.hostname === '' || parsed.hostname.includes(' '))
  {
    return null;
  }
  return candidate;
}
