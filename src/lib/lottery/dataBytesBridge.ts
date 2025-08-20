// src/lib/lottery/dataBytesBridge.ts
// Ensures we always have a data-bytes builder that returns base64.
// It tries known exports from './dataBytes' and falls back to a spec-accurate inline builder.

// Big-endian u64 writer
function u64be(n: bigint) {
  const b = new Uint8Array(8);
  for (let i = 7; i >= 0; i--) {
    b[i] = Number(n & 0xffn);
    n >>= 8n;
  }
  return b;
}

function concat(chunks: Uint8Array[]): Uint8Array {
  let len = 0;
  for (const c of chunks) len += c.length;
  const out = new Uint8Array(len);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

/** Spec-accurate inline builder */
export function buildDataBytesBase64Inline(
  sleepMinutesNum: number,
  minEntryQortNum: number
): string {
  const words: bigint[] = Array(33).fill(0n); // u64 indices 0..32
  const sleep = BigInt(Math.max(0, Math.floor(sleepMinutesNum)));
  const minAtoms = BigInt(Math.round(minEntryQortNum * 1e8));

  words[0] = sleep;
  words[1] = minAtoms;
  words[12] = 96n; // currentAddressByteLength
  words[16] = 2n; // paymentTxnType = PAYMENT
  // bestDistance seed: 0xFFFF... across 4 u64
  words[23] = 0xffff_ffff_ffff_ffffn;
  words[24] = 0xffff_ffff_ffff_ffffn;
  words[25] = 0xffff_ffff_ffff_ffffn;
  words[26] = 0xffff_ffff_ffff_ffffn;

  const totalBytes = BigInt(words.length * 8); // full data segment size in bytes
  words[32] = totalBytes;

  const bytes = concat(words.map(u64be));
  return typeof Buffer !== 'undefined'
    ? Buffer.from(bytes).toString('base64')
    : btoa(String.fromCharCode(...bytes));
}

export async function buildDataBytesBase64(
  sleepMinutes: number,
  minEntryQort: number
): Promise<string> {
  try {
    const mod: any = await import('./dataBytes');
    const candidates = [
      'buildDataBytesBase64',
      'dataBytesBase64',
      'encodeDataBytesBase64',
      'makeDataBytesBase64',
      'buildDataBytes', // may return Uint8Array
      'makeDataBytes',
      'encodeDataBytes',
    ];
    for (const key of candidates) {
      const fn = mod?.[key];
      if (typeof fn === 'function') {
        const res = fn(sleepMinutes, minEntryQort);
        if (typeof res === 'string') return res;
        if (res && typeof res === 'object' && 'length' in res) {
          // assume Uint8Array
          const b =
            typeof Buffer !== 'undefined'
              ? Buffer.from(res)
              : (res as Uint8Array);
          return typeof Buffer !== 'undefined'
            ? b.toString('base64')
            : btoa(String.fromCharCode(...Array.from(b)));
        }
      }
    }
  } catch (_e) {
    // ignore; fall through to inline builder
  }
  // Inline fallback
  return buildDataBytesBase64Inline(sleepMinutes, minEntryQort);
}

export default buildDataBytesBase64;
