import { describe, expect, it } from 'vitest';

import { copyPngBlob } from '../src/clipboard';

describe('copyPngBlob', () => {
  it('reports a clipboard that cannot be reached as a rejected promise, not a throw', async () => {
    // Node has no navigator.clipboard, so building the write throws synchronously, as an unsupported browser would.
    let result: Promise<void> | undefined;
    expect(() => {
      result = copyPngBlob(Promise.resolve(new Blob()));
    }).not.toThrow();
    await expect(result).rejects.toThrow();
  });
});
