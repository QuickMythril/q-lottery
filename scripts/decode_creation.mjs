//!/usr/bin/env node
// scripts/decode_creation.mjs
import crypto from 'node:crypto';

const KNOWN_HASHES = new Set([
  // Canonical Lottery v1.0.0
  'GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9',
]);

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const MAP = Object.fromEntries(ALPHABET.split('').map((c, i) => [c, i]));

function b58decode(s) {
  let n = 0n;
  for (const ch of s) {
    const v = MAP[ch];
    if (v === undefined) throw new Error('bad base58 char: ' + ch);
    n = n * 58n + BigInt(v);
  }
  const out = [];
  while (n > 0n) {
    out.push(Number(n & 0xffn));
    n >>= 8n;
  }
  out.reverse();
  let pad = 0;
  for (const ch of s) {
    if (ch === '1') pad++;
    else break;
  }
  return Uint8Array.from([...Array(pad).fill(0), ...out]);
}

function b58encode(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) + BigInt(b);
  let s = '';
  while (n > 0n) {
    s = ALPHABET[Number(n % 58n)] + s;
    n /= 58n;
  }
  let pad = 0;
  for (const b of bytes) {
    if (b === 0) pad++;
    else break;
  }
  return '1'.repeat(pad) + (s || '1');
}

function sha256B58(bytes) {
  const h = crypto.createHash('sha256').update(bytes).digest();
  return b58encode(h);
}

function u16be(buf, off) {
  return (buf[off] << 8) | buf[off + 1];
}
function u16le(buf, off) {
  return buf[off] | (buf[off + 1] << 8);
}

function readU64BE(bytes, off) {
  const b = Buffer.from(bytes.slice(off, off + 8));
  const n = BigInt('0x' + b.toString('hex'));
  return BigInt.asUintN(64, n);
}

function tryLocateCode(buf) {
  // Heuristic: scan potential header regions (0..64), interpret two bytes as length (BE or LE),
  // ensure slice fits, calculate code hash, and accept if it matches a known hash.
  for (let off = 0; off <= 64 && off + 2 < buf.length; off++) {
    for (const readLen of [u16be, u16le]) {
      const L = readLen(buf, off);
      if (L <= 0 || L > buf.length - (off + 2)) continue;
      const code = buf.slice(off + 2, off + 2 + L);
      const hash = sha256B58(code);
      if (KNOWN_HASHES.has(hash)) {
        const data = buf.slice(off + 2 + L);
        return {
          off,
          codeLen: L,
          code,
          data,
          codeHash: hash,
          endian: readLen === u16be ? 'BE' : 'LE',
        };
      }
    }
  }
  // Fallback: assume legacy layout at fixed offset 6 (old heuristic)
  if (buf.length > 8) {
    const L = u16be(buf, 4);
    if (L > 0 && L <= buf.length - 6) {
      const code = buf.slice(6, 6 + L);
      const hash = sha256B58(code);
      const data = buf.slice(6 + L);
      return {
        off: 4,
        codeLen: L,
        code,
        data,
        codeHash: hash,
        endian: 'BE(?)',
      };
    }
  }
  return null;
}

function parseDataBE(data) {
  // Return first 16 u64 words for inspection; map [0]=sleepMinutes, [1]=minAtoms by convention.
  const words = [];
  for (let i = 0; i + 8 <= data.length && words.length < 16; i += 8) {
    words.push(readU64BE(data, i).toString());
  }
  const sleepMinutes = words[0] ? Number(BigInt(words[0])) : undefined;
  const minAtoms = words[1] ? words[1] : undefined;
  const minQort = minAtoms ? Number(BigInt(minAtoms)) / 1e8 : undefined;
  return { words, sleepMinutes, minAtoms, minQort };
}

async function main() {
  const src = process.argv[2];
  if (!src) {
    console.error(
      'usage: node scripts/decode_creation.mjs "<creationBytesBase58>"'
    );
    process.exit(1);
  }
  const buf = b58decode(src.trim());
  const located = tryLocateCode(buf);
  if (!located) {
    console.error('could not locate code segment; unrecognized header layout');
    process.exit(2);
  }
  const parsed = parseDataBE(located.data);
  const out = {
    codeHash: located.codeHash,
    codeLen: located.codeLen,
    headerOffset: located.off,
    headerEndian: located.endian,
    sleepMinutes: parsed.sleepMinutes,
    minAtoms: parsed.minAtoms,
    minQort: parsed.minQort,
  };
  console.log(JSON.stringify(out, null, 2));
}
main();
