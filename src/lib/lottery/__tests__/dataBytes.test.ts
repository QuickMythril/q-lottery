import { describe, it, expect } from 'vitest';
import {
  buildLotteryDataBytes,
  VALUE_SIZE,
  addrSleepMinutes,
  addrMinimumAmount,
  addrDataSegmentByteLength,
  qortToAtoms,
} from '../dataBytes';

function readU64BE(buf: Uint8Array, wordIndex: number): bigint {
  const off = wordIndex * VALUE_SIZE;
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const hi = dv.getUint32(off, false);
  const lo = dv.getUint32(off + 4, false);
  return (BigInt(hi) << 32n) | BigInt(lo);
}

describe('buildLotteryDataBytes', () => {
  it('encodes inputs and constants correctly', () => {
    const out = buildLotteryDataBytes({ sleepMinutes: 1440, minimumQort: 2.5 });
    expect(out.length % VALUE_SIZE).toBe(0);
    expect(readU64BE(out, addrSleepMinutes)).toBe(1440n);
    expect(readU64BE(out, addrMinimumAmount)).toBe(qortToAtoms(2.5));
    // Historical deployments leave word 16 at 0; pre-seeding it breaks winner selection.
    expect(readU64BE(out, 16 /* word index */)).toBe(0n);
    expect(readU64BE(out, addrDataSegmentByteLength)).toBe(BigInt(out.length));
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
