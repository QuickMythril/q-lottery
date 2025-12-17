// src/lib/lottery/dataBytes.ts
export type BuildParams = { sleepMinutes: number; minimumQort: number };

export const VALUE_SIZE = 8; // bytes per u64
export const WORD_SIZE = VALUE_SIZE; // alias for tests expecting WORD_SIZE

export const addrSleepMinutes = 0;
export const addrMinimumAmount = 1;
// const addrSleepUntilTimestamp = 2
// const addrSleepUntilHeight = 3
// const addrWinningValue = 4 // +0..+3
// const addrCurrentAddress = 8 // +0..+3 (32 bytes)
const addrCurrentAddressByteLength = 12;
// const addrLastTxnTimestamp = 13
// const addrResult = 14
// const addrTxnType = 15
// NOTE: word 16 is left as 0 in historical deployments (do not pre-seed).
// const addrPaymentAmount = 17
// const addrNumberOfEntries = 18
// const addrCurrentDistance = 19 // +0..+3
const addrBestDistance = 23; // +0..+3
// const addrBestAddress = 27     // +0..+3
// const addrZero = 31
export const addrDataSegmentByteLength = 32;

const TOTAL_U64_WORDS = addrDataSegmentByteLength + 1; // inclusive

const U64_MAX = 2n ** 64n - 1n;

export function qortToAtoms(qort: number): bigint {
  if (!Number.isFinite(qort)) throw new Error('invalid minimumQort');
  const atoms = Math.round(qort * 1e8);
  return BigInt(atoms);
}

function setU64BE(view: DataView, wordIndex: number, v: bigint) {
  const offset = wordIndex * VALUE_SIZE;
  // @ts-ignore
  view.setBigUint64(offset, v & U64_MAX, false);
}

export function buildLotteryDataBytes({
  sleepMinutes,
  minimumQort,
}: BuildParams): Uint8Array {
  if (
    !Number.isInteger(sleepMinutes) ||
    sleepMinutes < 10 ||
    sleepMinutes > 43200
  ) {
    throw new Error('sleepMinutes out of range (10..43200)');
  }
  if (!(minimumQort > 0) || minimumQort < 0.01 || minimumQort > 1000) {
    throw new Error('minimumQort out of range (0.01..1000)');
  }

  const buf = new ArrayBuffer(TOTAL_U64_WORDS * VALUE_SIZE);
  const view = new DataView(buf);

  // Inputs
  setU64BE(view, addrSleepMinutes, BigInt(sleepMinutes));
  setU64BE(view, addrMinimumAmount, qortToAtoms(minimumQort));

  // Current address byte length (in bytes) = index * 8
  setU64BE(
    view,
    addrCurrentAddressByteLength,
    BigInt(addrCurrentAddressByteLength * VALUE_SIZE)
  );

  // Best distance seeded to 0xFF.. for four u64 words
  for (let i = 0; i < 4; i++) setU64BE(view, addrBestDistance + i, U64_MAX);

  // Data segment total byte length
  setU64BE(
    view,
    addrDataSegmentByteLength,
    BigInt(TOTAL_U64_WORDS * VALUE_SIZE)
  );

  return new Uint8Array(buf);
}

/** Convenience for the create endpoint. */
export function buildDataBytesBase64(
  sleepMinutes: number,
  minEntryQort: number
): string {
  const bytes = buildLotteryDataBytes({
    sleepMinutes,
    minimumQort: minEntryQort,
  });
  return toBase64(bytes);
}

export function toBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined')
    return Buffer.from(bytes).toString('base64');
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  // @ts-ignore
  return btoa(s);
}
