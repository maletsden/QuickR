const PNG_MIME_TYPE = 'image/png';

// Older browsers (and Firefox before 127) cannot put images on the clipboard; the Copy button is hidden there.
export function canCopyImage(): boolean
{
  return typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write !== undefined;
}

// Takes a promise so the write starts inside the click: Safari rejects clipboard writes made after an await.
export function copyPngBlob(blob: Promise<Blob>): Promise<void>
{
  return navigator.clipboard.write([new ClipboardItem({ [PNG_MIME_TYPE]: blob })]);
}
