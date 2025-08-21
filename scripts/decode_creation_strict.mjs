//!/usr/bin/env node
// scripts/decode_creation_strict.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const repoRoot = process.cwd();
const codeTsPath = path.join(repoRoot, 'src', 'lib', 'lottery', 'code.ts');
if (!fs.existsSync(codeTsPath)) {
  console.error('cannot find src/lib/lottery/code.ts — run from repo root');
  process.exit(2);
}
const codeTs = fs.readFileSync(codeTsPath, 'utf8');
const m = codeTs.match(/LOTTERY_CODE_BYTES_BASE64\s*=\s*"([A-Za-z0-9+/=]+)"/);
if (!m) {
  console.error('could not extract LOTTERY_CODE_BYTES_BASE64 from code.ts');
  process.exit(2);
}
const knownCode = Buffer.from(m[1], 'base64');

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const MAP = Object.fromEntries(ALPHABET.split('').map((c, i) => [c, i]));
function b58decode(s) {
  let n = 0n;
  for (const ch of s) {
    n = n * 58n + BigInt(MAP[ch]);
  }
  const out = [];
  while (n > 0n) {
    out.push(Number(n & 255n));
    n >>= 8n;
  }
  out.reverse();
  let pad = 0;
  for (const ch of s) {
    if (ch === '1') pad++;
    else break;
  }
  return Buffer.concat([Buffer.alloc(pad), Buffer.from(out)]);
}
function b58encode(bytes) {
  let n = 0n;
  for (const b of bytes) n = (n << 8n) + BigInt(b);
  let s = '';
  while (n > 0n) {
    const q = n / 58n;
    const r = Number(n - q * 58n);
    s = ALPHABET[r] + s;
    n = q;
  }
  let pad = 0;
  for (const b of bytes) {
    if (b === 0) pad++;
    else break;
  }
  return '1'.repeat(pad) + (s || '1');
}
function sha256b58(buf) {
  return b58encode(crypto.createHash('sha256').update(buf).digest());
}

const src = process.argv[2];
if (!src) {
  console.error(
    'usage: node scripts/decode_creation_strict.mjs <creationBytesBase58>'
  );
  process.exit(1);
}
const buf = b58decode(src.trim());

// search for known code blob
const idx = buf.indexOf(knownCode);
if (idx < 0) {
  console.error('known code blob not found inside creationBytes');
  console.log(
    JSON.stringify(
      {
        codeHash: sha256b58(buf.slice(0, Math.min(512, buf.length))),
        note: 'header/codelen unknown; cannot align',
      },
      null,
      2
    )
  );
  process.exit(3);
}
const code = buf.slice(idx, idx + knownCode.length);
const codeHash = sha256b58(code);
const data = buf.slice(idx + knownCode.length);

function u64be(b, off) {
  const slice = b.slice(off, off + 8);
  if (slice.length < 8) return undefined;
  const n = BigInt('0x' + Buffer.from(slice).toString('hex'));
  return Number(BigInt.asUintN(64, n));
}
const sleepMinutes = u64be(data, 0);
const minAtomsBig = (function () {
  const slice = data.slice(8, 16);
  if (slice.length < 8) return undefined;
  const n = BigInt('0x' + Buffer.from(slice).toString('hex'));
  return n.toString();
})();
const minQort = minAtomsBig ? Number(BigInt(minAtomsBig)) / 1e8 : undefined;

const words = [];
for (let i = 0; i < 16; i++) {
  const v = u64be(data, i * 8);
  words.push(v === undefined ? null : String(v));
}

console.log(
  JSON.stringify(
    {
      codeHash,
      codeLen: knownCode.length,
      dataOffset: idx + knownCode.length,
      sleepMinutes,
      minAtoms: minAtomsBig,
      minQort,
      firstWords: words,
    },
    null,
    2
  )
);
