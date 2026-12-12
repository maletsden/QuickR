const BYTES_PER_MIB = 1024 * 1024;
const LOGO_MAX_MIB = 5;
const LOGO_MAX_BYTES = LOGO_MAX_MIB * BYTES_PER_MIB;

// MIME type and the name shown in the error message.
const LOGO_FORMATS: readonly { type: string; name: string }[] = [
  { type: 'image/png', name: 'PNG' },
  { type: 'image/jpeg', name: 'JPEG' },
  { type: 'image/svg+xml', name: 'SVG' },
  { type: 'image/webp', name: 'WebP' },
  { type: 'image/gif', name: 'GIF' },
];

export const ACCEPTED_LOGO_TYPES: readonly string[] = LOGO_FORMATS.map((format) => format.type);

function formatNameList(): string
{
  const names = LOGO_FORMATS.map((format) => format.name);
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
}

// Returns an error message, or null when the file is acceptable.
export function validateLogoFile(file: { type: string; size: number }): string | null
{
  if (!ACCEPTED_LOGO_TYPES.includes(file.type))
  {
    return `Logo must be a ${formatNameList()} image.`;
  }
  if (file.size > LOGO_MAX_BYTES)
  {
    return `Logo must be ${LOGO_MAX_MIB} MiB or smaller.`;
  }
  return null;
}

type LogoResult = { dataUrl: string } | { error: string };

const UNREADABLE_LOGO_ERROR = 'Logo could not be read as an image.';

// Validates, reads and decodes the logo. Decoding catches files whose type passes but content is not an image
// (e.g. a renamed PDF): qr-code-styling waits forever for an image that never loads.
export async function loadLogo(
  file: File,
  read: (file: File) => Promise<string> = readLogo,
  decode: (dataUrl: string) => Promise<void> = decodeImage,
): Promise<LogoResult>
{
  const error = validateLogoFile(file);
  if (error !== null)
  {
    return { error };
  }
  try
  {
    const dataUrl = await read(file);
    await decode(dataUrl);
    return { dataUrl };
  }
  catch
  {
    return { error: UNREADABLE_LOGO_ERROR };
  }
}

async function decodeImage(dataUrl: string): Promise<void>
{
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  // An SVG without intrinsic size decodes but would be drawn at 0x0.
  if (image.naturalWidth === 0 || image.naturalHeight === 0)
  {
    throw new Error(UNREADABLE_LOGO_ERROR);
  }
}

function readLogo(file: File): Promise<string>
{
  return new Promise((resolve, reject) =>
  {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Logo could not be read.'));
    reader.readAsDataURL(file);
  });
}
