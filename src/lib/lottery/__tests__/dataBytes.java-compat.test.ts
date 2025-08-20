// src/lib/lottery/__tests__/dataBytes.java-compat.test.ts
import { describe, it, expect } from 'vitest';
import {
  buildLotteryDataBytes,
  WORD_SIZE,
  addrSleepMinutes,
  addrMinimumAmount,
  qortToAtoms,
} from '../dataBytes';

// Helper reads a u64 from a BYTE offset (not word index), big-endian
function readU64BE(bytes: Uint8Array, byteOffset: number): bigint {
  let v = 0n;
  for (let i = 0; i < 8; i++)
    v = (v << 8n) | BigInt(bytes[byteOffset + i] ?? 0);
  return v;
}

describe('dataBytes (layout sanity)', () => {
  it('encodes inputs and constants correctly', () => {
    const out = buildLotteryDataBytes({ sleepMinutes: 1440, minimumQort: 2.5 });
    expect(out.length % WORD_SIZE).toBe(0);
    // NOTE: pass BYTE OFFSETS to readU64BE
    expect(readU64BE(out, addrSleepMinutes * WORD_SIZE)).toBe(1440n);
    expect(readU64BE(out, addrMinimumAmount * WORD_SIZE)).toBe(
      qortToAtoms(2.5)
    );
    // bestDistance seed check (first u64 of the quartet = 0xFFFF...)
    const bestOffset = 23 /* addrBestDistance */ * WORD_SIZE;
    expect(readU64BE(out, bestOffset)).toBe(0xffff_ffff_ffff_ffffn);
  });

  it('validates ranges', () => {
    expect(() =>
      buildLotteryDataBytes({ sleepMinutes: 5, minimumQort: 2.5 })
    ).toThrow();
    expect(() =>
      buildLotteryDataBytes({ sleepMinutes: 1440, minimumQort: 0 })
    ).toThrow();
  });
});
