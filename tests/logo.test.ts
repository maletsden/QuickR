import { describe, expect, it } from 'vitest';

import { validateLogoFile } from '../src/logo';

const SMALL_FILE_BYTES = 1000;
const HUGE_FILE_BYTES = 30 * 1024 * 1024;

describe('validateLogoFile', () => {
  it('accepts a small PNG', () => {
    expect(validateLogoFile({ type: 'image/png', size: SMALL_FILE_BYTES })).toBeNull();
  });

  it('rejects a non-image', () => {
    expect(validateLogoFile({ type: 'application/pdf', size: SMALL_FILE_BYTES })).toMatch(/image/i);
  });

  it('rejects a file over 5 MiB', () => {
    expect(validateLogoFile({ type: 'image/jpeg', size: HUGE_FILE_BYTES })).toMatch(/5 MiB/);
  });
});
