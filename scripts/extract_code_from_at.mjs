//!/usr/bin/env node
// scripts/extract_code_from_at.mjs
import fs from 'node:fs';
import crypto from 'node:crypto';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const MAP = Object.fromEntries(ALPHABET.split('').map((c, i) => [c, i]));
function b58dec(s) {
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
function b58enc(b) {
  let n = 0n;
  for (const x of b) {
    n = (n << 8n) + BigInt(x);
  }
  let s = '';
  while (n > 0n) {
    const q = n / 58n;
    const r = Number(n - q * 58n);
    s = ALPHABET[r] + s;
    n = q;
  }
  let pad = 0;
  for (const x of b) {
    if (x === 0) pad++;
    else break;
  }
  return '1'.repeat(pad) + (s || '1');
}

const base = process.argv[2];
const addr = process.argv[3];
if (!base || !addr) {
  console.error(
    'usage: node scripts/extract_code_from_at.mjs <http://node:port> <ATAddress>'
  );
  process.exit(1);
}
const url = `${base.replace(/\/$/, '')}/at/${addr}`;
const res = await fetch(url);
if (!res.ok) {
  console.error('fetch failed', res.status, res.statusText);
  process.exit(2);
}
const j = await res.json();
const b58 = j.codeBytes;
if (!b58) {
  console.error('no codeBytes in response');
  process.exit(3);
}
const buf = b58dec(b58);
const sha = crypto.createHash('sha256').update(buf).digest();
console.log(
  JSON.stringify(
    {
      ATAddress: addr,
      codeHashFromNode: j.codeHash,
      recomputedHash: b58enc(sha),
      codeBytesBase64: Buffer.from(buf).toString('base64'),
    },
    null,
    2
  )
);
