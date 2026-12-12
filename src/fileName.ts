export type DownloadExtension = 'png' | 'svg';

const UNSAFE_HOST_CHARACTERS = /[^a-z0-9.-]/g;
const FILE_NAME_PREFIX = 'qr';

// Without extension, as qr-code-styling's download() appends it.
export function fileBaseName(url: string): string
{
  let hostname: string;
  try
  {
    hostname = new URL(url).hostname;
  }
  catch
  {
    return FILE_NAME_PREFIX;
  }
  // URL already lowercases and punycodes the host; replace what is left (e.g. IPv6 brackets and colons).
  const safeHost = hostname.replace(UNSAFE_HOST_CHARACTERS, '-');
  if (safeHost === '')
  {
    return FILE_NAME_PREFIX;
  }
  return `${FILE_NAME_PREFIX}-${safeHost}`;
}

export function fileName(url: string, extension: DownloadExtension): string
{
  return `${fileBaseName(url)}.${extension}`;
}
