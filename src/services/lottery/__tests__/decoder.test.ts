import { describe, it, expect } from 'vitest';
import { decodeLotteryDataSegment, atomsToQort } from '../decoder';
import { U64 } from '../dataLayout';

function makeDataSegment(
  overrides: Partial<Record<keyof typeof U64, bigint>> = {}
) {
  // Build a fake data segment with 33 u64 words (0..32) initialized to zero
  const WORDS = 33;
  const buf = new ArrayBuffer(WORDS * 8);
  const view = new DataView(buf);
  const set = (idx: number, val: bigint) => {
    const hi = Number((val >> 32n) & 0xffffffffn);
    const lo = Number(val & 0xffffffffn);
    view.setUint32(idx * 8 + 0, hi, false);
    view.setUint32(idx * 8 + 4, lo, false);
  };
  // defaults
  set(U64.sleepMinutes, 60n);
  set(U64.minimumAmount, 520000000n); // 5.2 QORT
  set(U64.numberOfEntries, 3n);
  // bestAddress bytes (32 bytes)
  const bestAddrStart = U64.bestAddress0 * 8;
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < 32; i++) bytes[bestAddrStart + i] = i;

  // overrides
  for (const [k, v] of Object.entries(overrides)) {
    // @ts-ignore
    set(U64[k as keyof typeof U64], v as bigint);
  }
  return new Uint8Array(buf);
}

describe('decodeLotteryDataSegment', () => {
  it('decodes core fields', () => {
    const data = makeDataSegment();
    const decoded = decodeLotteryDataSegment(data);
    expect(decoded.sleepMinutes).toBe(60);
    expect(atomsToQort(decoded.minimumAmountAtoms)).toBeCloseTo(5.2, 8);
    expect(decoded.numberOfEntries).toBe(3);
    expect(decoded.bestAddressBytes.byteLength).toBe(32);
    // spot-check first/last byte from our fixture
    expect(decoded.bestAddressBytes[0]).toBe(0);
    expect(decoded.bestAddressBytes[31]).toBe(31);
  });
  it('handles overrides', () => {
    const data = makeDataSegment({ minimumAmount: 10000000n }); // 0.1
    const decoded = decodeLotteryDataSegment(data);
    expect(atomsToQort(decoded.minimumAmountAtoms)).toBeCloseTo(0.1, 8);
  });
});
