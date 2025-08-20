// src/services/chain/__tests__/lottery_codebytes_from_history.test.ts
import { describe, it, expect } from 'vitest';
import { LOTTERY_CODE_BYTES_BASE64 } from '../../../../src/lib/lottery/code';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const MAP: Record<string, number> = Object.fromEntries(
  ALPHABET.split('').map((c, i) => [c, i])
) as any;
function b58decode(s: string): Uint8Array {
  let n = 0n;
  for (const ch of s) n = n * 58n + BigInt(MAP[ch]);
  const out: number[] = [];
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
  return Uint8Array.from([...Array(pad).fill(0), ...out]);
}

function computeHashB58(bytes: Uint8Array): string {
  const crypto = require('crypto');
  const sha = crypto.createHash('sha256').update(Buffer.from(bytes)).digest();
  // base58 encode
  let nn = 0n;
  for (const b of sha) nn = (nn << 8n) + BigInt(b);
  let s = '';
  while (nn > 0n) {
    const q = nn / 58n;
    const r = Number(nn - q * 58n);
    s = ALPHABET[r] + s;
    nn = q;
  }
  let pad = 0;
  for (const b of sha) {
    if (b === 0) pad++;
    else break;
  }
  return '1'.repeat(pad) + (s || '1');
}

describe('historical LOTTERY code bytes', () => {
  it('bundled bytes match a known historical GA2 codeBytes; hash is canonical', () => {
    // codeBytes base58 taken from a real historical LOTTERY AT (GA2 family)
    const historicalCodeB58 =
      '3fQk7u6nxxBfEoDCtuKwymEUV3EVa2PWUS8vJLsWZAiNt1A6JhWpnzTd1rDN1BoXxFuYvwH1WdxoqFPKxBfoYETH3B7VGjm4hGUtneH1X1kd7bDV4i7FpLmCgLctFnkTUjMtDGGEDnPXrapqLfdhZEk5cyND48niB5pveZmdeq1cXHTmsjMP4xDUNbUCUqUrW6W4oN9YDjVkaaVLRM39D1T5B1hP7nhtvDHrv48FTVTFxFki9cAN6QQz4zADpe5Dgw69T8H2mr9u4ENSmnfo9u5JHAbXcdGYVbkZ6NznGz99Ni1p1daqLpSDv4X45ceDvSAykjudYaHuvfmYdyMS1hRDYCg1z1AYJST8ckpmQax9MQx6vUGcZwijS7SXJNjC8x1dMwnWvSswpjAXAwhXuP77V6Vejj2SiuBBhVugaJtNRWknCvFFf35TBKknqZdiyqw2yHcZjxGAKEBnSqE5g5mVGWTEsMpbAVeUTgvnGuDaH42k71EbeHPsDrESL6dAkZdGaGFg5LVYsSChPi5MQVhrUBbA5KjejFjD';
    const historicalCode = Buffer.from(b58decode(historicalCodeB58));
    const bundledCode = Buffer.from(LOTTERY_CODE_BYTES_BASE64, 'base64');
    expect(Buffer.compare(historicalCode, bundledCode) === 0).toBe(true);
    const hash = computeHashB58(bundledCode);
    expect(hash).toBe('GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9');
  });
});
