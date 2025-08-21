//!/usr/bin/env node
// scripts/b58_sha256.mjs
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
const src = process.argv[2];
if (!src) {
  console.error('usage: node scripts/b58_sha256.mjs <base58>');
  process.exit(1);
}
const buf = b58dec(src.trim());
const hash = b58enc(crypto.createHash('sha256').update(buf).digest());
console.log(hash);
