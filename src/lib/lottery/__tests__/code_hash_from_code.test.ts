// src/lib/lottery/__tests__/code_hash_from_code.test.ts
import { describe, it, expect } from 'vitest'
import LOTTERY_CODE_BYTES_BASE64 from '../../lottery/code'

// minimal base58 (encode) for test only
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
function b58encode(bytes: Uint8Array): string {
  let x = BigInt('0x' + Buffer.from(bytes).toString('hex'))
  const chars: string[] = []
  while (x > 0n) { const r = Number(x % 58n); x = x / 58n; chars.push(ALPHABET[r]) }
  chars.reverse()
  let pad = 0; for (const b of bytes) { if (b === 0) pad++; else break }
  return '1'.repeat(pad) + (chars.join('') || '1')
}

describe('LOTTERY code bytes → canonical code hash', () => {
  it('computes Base58(SHA-256(code)) matching canonical hash', async () => {
    const code = Buffer.from(LOTTERY_CODE_BYTES_BASE64, 'base64')
    const digest = await crypto.subtle.digest('SHA-256', code)
    const b58 = b58encode(new Uint8Array(digest))
    expect(b58).toBe('8xyGZxdGLo7EhHv1aLSVGbXBuCg4F7Xst6iW27yNK2SQ')
  })
})
