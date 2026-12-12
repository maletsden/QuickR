export const LOGO_MAX_BYTES = 5 * 1024 * 1024;

export const ACCEPTED_LOGO_TYPES: readonly string[] = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp', 'image/gif'];

// Returns an error message, or null when the file is acceptable.
export function validateLogoFile(file: { type: string; size: number }): string | null
{
  if (!ACCEPTED_LOGO_TYPES.includes(file.type))
  {
    return 'Logo must be a PNG, JPEG, SVG, WebP or GIF image.';
  }
  if (file.size > LOGO_MAX_BYTES)
  {
    return 'Logo must be 5 MiB or smaller.';
  }
  return null;
}

export function readLogo(file: File): Promise<string>
{
  return new Promise((resolve, reject) =>
  {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Logo could not be read.'));
    reader.readAsDataURL(file);
  });
}
