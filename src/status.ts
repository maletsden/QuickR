import type { ContrastWarning } from './contrast';
import type { Scheme } from './types';

export type UrlState = 'empty' | 'invalid' | 'too-long' | 'ok';

export interface StatusBadge
{
  tone: 'ok' | 'warning';
  text: string;
}

export interface PreviewStatus
{
  // Shown in place of the code; null when a code is rendered.
  emptyText: string | null;
  badges: StatusBadge[];
}

export interface StatusInput
{
  urlState: UrlState;
  hasLogo: boolean;
  logoError: string | null;
  contrast: ContrastWarning[];
  scheme: Scheme;
  // Minimum PNG px when format is png and the chosen size is below it; null otherwise (always null in svg mode).
  pngTooSmallMinimumPx: number | null;
  copyError: string | null;
}

const EMPTY_TEXT = 'Paste a link to start';
const INVALID_URL_TEXT = 'Enter a valid URL.';
const TOO_LONG_WITH_LOGO_TEXT = 'URL too long for a QR code with a logo.';
const TOO_LONG_TEXT = 'URL too long for a QR code.';
const SCANNABLE_TEXT = '✓ Scannable';
const CONTRAST_MESSAGES: Record<ContrastWarning, string> = {
  'low-contrast': 'Low contrast between code and background. Some scanners may fail to read it.',
  inverted: 'Light code on a dark background. Some scanners cannot read inverted codes.',
};
const HTTP_NOTE = 'Some phones warn before opening http:// links.';

function emptyTextFor(input: StatusInput): string | null
{
  switch (input.urlState)
  {
    case 'empty':
      return EMPTY_TEXT;
    case 'invalid':
      return INVALID_URL_TEXT;
    case 'too-long':
      return input.hasLogo ? TOO_LONG_WITH_LOGO_TEXT : TOO_LONG_TEXT;
    case 'ok':
      return null;
  }
}

function warning(text: string): StatusBadge
{
  return { tone: 'warning', text };
}

export function previewStatus(input: StatusInput): PreviewStatus
{
  const badges: StatusBadge[] = [];
  // A logo error comes from the logo pick, not the code, so it shows even without a code.
  const logoBadges = input.logoError === null ? [] : [warning(input.logoError)];
  if (input.urlState !== 'ok')
  {
    return { emptyText: emptyTextFor(input), badges: logoBadges };
  }

  // The http note and PNG size do not affect whether the code scans, so they keep the Scannable badge.
  if (input.contrast.length === 0)
  {
    badges.push({ tone: 'ok', text: SCANNABLE_TEXT });
  }
  badges.push(...logoBadges);
  for (const contrastWarning of input.contrast)
  {
    badges.push(warning(CONTRAST_MESSAGES[contrastWarning]));
  }
  if (input.pngTooSmallMinimumPx !== null)
  {
    badges.push(warning(`PNG size too small for this URL. Use at least ${input.pngTooSmallMinimumPx} px.`));
  }
  if (input.scheme === 'http')
  {
    badges.push(warning(HTTP_NOTE));
  }
  if (input.copyError !== null)
  {
    badges.push(warning(input.copyError));
  }
  return { emptyText: null, badges };
}

// Screen readers announce every change to the status region, so an unchanged status must not be redrawn.
export function isSameStatus(previous: PreviewStatus, next: PreviewStatus): boolean
{
  if (previous.emptyText !== next.emptyText || previous.badges.length !== next.badges.length)
  {
    return false;
  }
  return previous.badges.every((badge, index) => badge.tone === next.badges[index].tone && badge.text === next.badges[index].text);
}
