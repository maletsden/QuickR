const PNG_MIME_TYPE = 'image/png';

// Older browsers (and Firefox before 127) cannot put images on the clipboard; the Copy button is hidden there.
export function canCopyImage(): boolean
{
  return typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write !== undefined;
}

// Takes a promise so the write starts inside the click: Safari rejects clipboard writes made after an await.
// Async so a synchronous failure (no clipboard, ClipboardItem refusing the type) reaches the caller as a rejection.
export async function copyPngBlob(pngPromise: Promise<Blob>): Promise<void>
{
  await navigator.clipboard.write([new ClipboardItem({ [PNG_MIME_TYPE]: pngPromise })]);
}
