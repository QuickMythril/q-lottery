// src/lib/lottery/__tests__/codeSource.test.ts
import { describe, it, expect } from 'vitest';
import { readLotteryCodeBytesBase64, hasRealCodeBytes } from '../codeSource';

describe('codeSource simplified loader', () => {
  it('returns fallback when bundled bytes are valid', () => {
    const { value, source } = readLotteryCodeBytesBase64();
    expect(source).toBe('fallback');
    expect(typeof value).toBe('string');
    expect((value as string).length).toBeGreaterThan(100);
  });

  it('hasRealCodeBytes rejects placeholders', () => {
    expect(hasRealCodeBytes('REPLACE_ABC')).toBe(false);
    expect(hasRealCodeBytes('')).toBe(false);
    expect(hasRealCodeBytes(undefined as any)).toBe(false);
    expect(hasRealCodeBytes('QUJD')).toBe(true); // 'ABC' in base64
  });
});
