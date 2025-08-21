import { U64, WORDS } from './dataLayout';

function readU64BE(view: DataView, wordIndex: number): bigint {
  const byteOffset = wordIndex * 8;
  const high = view.getUint32(byteOffset, false);
  const low = view.getUint32(byteOffset + 4, false);
  return (BigInt(high) << 32n) | BigInt(low);
}

function sliceBytes(
  view: DataView,
  wordIndex: number,
  words: number
): Uint8Array {
  const start = wordIndex * 8;
  return new Uint8Array(view.buffer, view.byteOffset + start, words * 8);
}

export interface DecodedLotteryData {
  sleepMinutes: number;
  minimumAmountAtoms: bigint;
  numberOfEntries: number;
  bestAddressBytes: Uint8Array; // 32 bytes (opaque; not base58 here)
  sleepUntilTimestamp?: number; // unix ms if available
}

/** Decode the subset of fields we need for v1.1 surfaces. */
export function decodeLotteryDataSegment(
  bytes: ArrayBuffer | Uint8Array
): DecodedLotteryData {
  const buffer =
    bytes instanceof Uint8Array
      ? bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength
        )
      : bytes;
  const view = new DataView(buffer);

  const sleepMinutes = Number(readU64BE(view, U64.sleepMinutes));
  const sleepUntilRaw = readU64BE(view, U64.sleepUntilTimestamp);
  let sleepUntilTimestamp: number | undefined = Number(sleepUntilRaw);
  if (
    sleepUntilTimestamp &&
    sleepUntilTimestamp > 0 &&
    sleepUntilTimestamp < 1e12
  ) {
    sleepUntilTimestamp = sleepUntilTimestamp * 1000; // normalize seconds→ms
  }
  const minimumAmountAtoms = readU64BE(view, U64.minimumAmount);
  const numberOfEntries = Number(readU64BE(view, U64.numberOfEntries));

  const bestAddressBytes = sliceBytes(
    view,
    U64.bestAddress0,
    WORDS.addressWords
  );

  return {
    sleepMinutes,
    minimumAmountAtoms,
    numberOfEntries,
    bestAddressBytes,
    sleepUntilTimestamp,
  };
}

/** Helper: atoms (1e-8) to QORT number. */
export function atomsToQort(atoms: bigint): number {
  // Keep precision to 8 dp as JS number is sufficient for UI display
  return Number(atoms) / 1e8;
}
