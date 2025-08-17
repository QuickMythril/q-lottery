// src/lib/lottery/dataBytes.ts
// Build dataBytes for the Lottery AT (CIYAM AT v2). Big-endian 64-bit words.
export const VALUE_SIZE = 8;

// Data layout (word indices)
export const addrSleepMinutes = 0;
export const addrMinimumAmount = 1;
export const addrCurrentAddressByteLength = 12;
export const addrPaymentTxnType = 16;
export const addrBestDistance = 23; // spans 23..26 (4 words)
export const addrDataSegmentByteLength = 32;

export const TOTAL_WORDS = 33; // 33 * 8 = 264 bytes

function setU64BE(view: DataView, byteOffset: number, value: bigint) {
  // Writes unsigned 64-bit big-endian
  const hi = Number((value >> 32n) & 0xFFFFFFFFn);
  const lo = Number(value & 0xFFFFFFFFn);
  view.setUint32(byteOffset + 0, hi, false);
  view.setUint32(byteOffset + 4, lo, false);
}

export function qortToAtoms(qort: number): bigint {
  return BigInt(Math.round(qort * 1e8));
}

export function buildLotteryDataBytes(params: {
  sleepMinutes: number;          // 10 .. 43200
  minimumQort: number;           // 0.01 .. 1000
}): Uint8Array {
  if (!Number.isFinite(params.sleepMinutes) || params.sleepMinutes < 10 || params.sleepMinutes > 43200) {
    throw new Error("sleepMinutes must be between 10 and 43200 (minutes).");
  }
  if (!Number.isFinite(params.minimumQort) || params.minimumQort < 0.01 || params.minimumQort > 1000) {
    throw new Error("minimumQort must be between 0.01 and 1000.");
  }

  const buf = new ArrayBuffer(TOTAL_WORDS * VALUE_SIZE);
  const view = new DataView(buf);

  // Inputs
  setU64BE(view, addrSleepMinutes * VALUE_SIZE, BigInt(params.sleepMinutes));
  setU64BE(view, addrMinimumAmount * VALUE_SIZE, qortToAtoms(params.minimumQort));

  // Constants
  setU64BE(view, addrCurrentAddressByteLength * VALUE_SIZE, BigInt(addrCurrentAddressByteLength * VALUE_SIZE)); // 96
  setU64BE(view, addrPaymentTxnType * VALUE_SIZE, 0n); // PAYMENT = 0
  // bestDistance = 0xFF..FF (4 words)
  for (let i = 0; i < 4; i++) {
    setU64BE(view, (addrBestDistance + i) * VALUE_SIZE, 0xFFFFFFFFFFFFFFFFn);
  }
  // total data bytes
  setU64BE(view, addrDataSegmentByteLength * VALUE_SIZE, BigInt(TOTAL_WORDS * VALUE_SIZE));

  return new Uint8Array(buf);
}

export function toBase64(u8: Uint8Array): string {
  if (typeof window !== "undefined" && 'btoa' in window) {
    let bin = "";
    u8.forEach(b => bin += String.fromCharCode(b));
    return btoa(bin);
  }
  // Node
  // @ts-ignore
  return Buffer.from(u8).toString("base64");
}
