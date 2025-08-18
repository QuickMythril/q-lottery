// src/services/chain/__tests__/lottery_codebytes_from_history.test.ts
import { describe, it, expect } from 'vitest'
import LOTTERY_CODE_BYTES_BASE64 from '../../../../src/lib/lottery/code'

// Minimal base58 decoder/encoder (Bitcoin alphabet)
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz' as const
const MAP: Record<string, number> = Object.fromEntries(Array.from(ALPHABET).map((c, i) => [c, i]))

function b58decode(s: string): Uint8Array {
  let n = 0n
  for (const ch of s) {
    const v = MAP[ch]
    if (v === undefined) throw new Error('Invalid base58 char: ' + ch)
    n = n * 58n + BigInt(v)
  }
  const out: number[] = []
  while (n > 0n) { out.push(Number(n & 0xffn)); n >>= 8n }
  out.reverse()
  let pad = 0; for (const ch of s) { if (ch === '1') pad++; else break }
  return new Uint8Array([...Array(pad).fill(0), ...out])
}

function b58encode(bytes: Uint8Array): string {
  let x = BigInt('0x' + Buffer.from(bytes).toString('hex'))
  const out: string[] = []
  while (x > 0n) { const r = Number(x % 58n); x = x / 58n; out.push(ALPHABET[r]) }
  out.reverse()
  let pad = 0; for (const b of bytes) { if (b === 0) pad++; else break }
  return '1'.repeat(pad) + (out.join('') || '1')
}

function extractCodeB64(creationB58: string): string {
  const b = b58decode(creationB58)
  const codeLen = (b[4] << 8) | b[5]
  const code = b.slice(6, 6 + codeLen)
  return Buffer.from(code).toString('base64')
}

describe('historical LOTTERY code bytes', () => {
  it('bundled bytes match a known-good historical LOTTERY deploy; hash is canonical', async () => {
    const creation = `1i7sLQfQb3JU6Wek6x1bezdWAPyBso43vchvJMokNcp7M11wrqQZjHoh9xL4hkDPb2GgkiUxqvotuhBpdLptoiSnc8FsjFgv8mjshtSoHx6HjJa3GfA6dJAud4nYyarxq7EhzLYWqFYqf539Sjb3vCJvdGaHETrTQBwHRfWcgF79kHCmdmsBkUknZ5otKj25QccwUS7Pi6w1oRNS8YiX4ntecopmLwWunjTvXphXa6YCiW6pDo45iBZHH48byvKjcPkS7QzsT77S6cULGAyVHwcXRQLhbZRz2qwD1BG42FENzLDw5zDaLDpLzuN5E9PimqC2ZLE687JLPDa7AixVsrwAKQNEx6nWRCW5y8CoFJqbDASk2T3U9dg7QiAPLAJ25oDMVs3ZeMRGTDkTZapocg4SZBbJRvP1JHg5sYNQ8X1osKjakvVBf6zMaip6E3NFZWAw3G415H5Cb6TKXrh1W7Lc2HQ8D9NjZDE86dgoCSrFNNkhcJR3RGvdLxK3TnM5isBX2nY7zbLRSNkmS4YQRpRJeTyBPTBFFQUQnpoS8wpxfHZhhPSYF59mPZwDn8cCvJCNzioUJnL4bGAKpAZum7x457SdgcNth5HJx9tBeMAEeXEexBoAqfB4cXtWN53QWA3BWuNHpnDPiwx23MLstpSByq9MK6vSpPYgioUTEQD8qtbni8hR9SdqCmJhp6Rdpf9YHZJ2Ly2DW8aHUCXGRNMsmhTGWQSb6SrYd4Z5j1qZ8r689yXB9VtZGjNLL1gYuR2YkDDnYFhrxkx16GUFZCf7kXy67RQXe8Q4TeP81C3aXdu2c4GGH5PN2ADemHNsn6ktakV6SH1w5KBAvfRRy1Q9PBhRF9bRyYtStxULPtoNqNgiyLCdoQKE9iFtNQL6rw3qdpQvh7HTGHvynWi73ZUpHGUxocSUbZPAbZ`

    // bundled bytes equal the code segment from this historical creation
    const codeB64 = extractCodeB64(creation)
    expect(codeB64).toEqual(LOTTERY_CODE_BYTES_BASE64)

    // Code hash = Base58(SHA-256(code))
    const code = Buffer.from(LOTTERY_CODE_BYTES_BASE64, 'base64')
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', code))
    const hash58 = b58encode(digest)
    expect(hash58).toBe('8xyGZxdGLo7EhHv1aLSVGbXBuCg4F7Xst6iW27yNK2SQ')
  })
})
