// scripts/compute_codehash.js
// Usage: node scripts/compute_codehash.js
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const file = path.resolve(__dirname, '../src/lib/lottery/code.ts');
const txt = fs.readFileSync(file, 'utf8');
const m = txt.match(/LOTTERY_CODE_BYTES_BASE64\s*=\s*"(.*?)"/s);
if (!m) {
  console.error(
    'Could not find LOTTERY_CODE_BYTES_BASE64 in src/lib/lottery/code.ts'
  );
  process.exit(1);
}
const b64 = m[1].replace(/\n/g, '');
const bytes = Buffer.from(b64, 'base64');
const digest = crypto.createHash('sha256').update(bytes).digest();

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function b58encode(buf) {
  let x = BigInt('0x' + buf.toString('hex'));
  let out = '';
  while (x > 0n) {
    const r = Number(x % 58n);
    x = x / 58n;
    out = ALPHABET[r] + out;
  }
  // leading zero bytes -> '1'
  let pad = 0;
  for (const b of buf) {
    if (b === 0) pad++;
    else break;
  }
  return '1'.repeat(pad) + (out || '1');
}

console.log('Base58(SHA-256(code)) =', b58encode(digest));
