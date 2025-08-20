// src/lib/lottery/codeSource.ts
import { LOTTERY_CODE_BYTES_BASE64 } from './code';

export function hasRealCodeBytes(b64?: string): boolean {
  if (!b64) return false;
  if (b64.startsWith('REPLACE_')) return false;
  try {
    const buf =
      typeof Buffer !== 'undefined'
        ? Buffer.from(b64, 'base64')
        : Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return !!buf && buf.length > 0;
  } catch {
    return false;
  }
}

/** env is removed; we always ship bundled bytes. */
export function readLotteryCodeBytesBase64(): {
  value: string;
  source: 'fallback' | 'missing';
} {
  const value = LOTTERY_CODE_BYTES_BASE64;
  return hasRealCodeBytes(value)
    ? { value, source: 'fallback' }
    : { value, source: 'missing' };
}

export default readLotteryCodeBytesBase64;
