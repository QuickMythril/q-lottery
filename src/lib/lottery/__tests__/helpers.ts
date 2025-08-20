// src/lib/lottery/__tests__/helpers.ts
export const ALPHABET =
  '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export function b58encode(buf: Uint8Array | Buffer): string {
  let n = 0n;
  for (const b of buf as any) n = (n << 8n) + BigInt(b);
  let s = '';
  while (n > 0n) {
    const q = n / 58n;
    const r = Number(n - q * 58n);
    s = ALPHABET[r] + s;
    n = q;
  }
  let pad = 0;
  for (const b of buf as any) {
    if (b === 0) pad++;
    else break;
  }
  return '1'.repeat(pad) + (s || '1');
}

export function computeCodeHashBase58(code: Buffer): string {
  const sha = require('crypto').createHash('sha256').update(code).digest();
  return b58encode(sha);
}
