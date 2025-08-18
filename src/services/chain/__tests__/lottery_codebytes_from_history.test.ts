import { describe, it, expect } from 'vitest'
import LOTTERY_CODE_BYTES_BASE64 from '../../../../src/lib/lottery/code'
import { readLotteryCodeBytesBase64 } from '../../../../src/lib/lottery/codeSource'

// Minimal base58 decoder (Bitcoin alphabet)
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const MAP: Record<string, number> = Object.fromEntries(Array.from(ALPHABET).map((c, i) => [c, i]))

function b58decode(s: string): Uint8Array {
  let n = 0n
  for (const ch of s) n = n * 58n + BigInt(MAP[ch])
  let bytes: number[] = []
  while (n > 0n) { bytes.push(Number(n & 0xffn)); n >>= 8n; }
  bytes = bytes.reverse()
  let pad = 0
  for (const ch of s) { if (ch === '1') pad++; else break }
  return new Uint8Array([...Array(pad).fill(0), ...bytes])
}

function extractCodeB64(creationB58: string): string {
  const b = b58decode(creationB58)
  const codeLen = (b[4] << 8) | b[5]
  const code = b.slice(6, 6 + codeLen)
  return Buffer.from(code).toString('base64')
}

describe('historical LOTTERY code bytes', () => {
  it('fallback matches known-good chain deployments', () => {
    const creation = '1i7sLQfQb3JU6Wek6x1bezdWAPyBso43vchvJMokNcp7M11wrqQZjHoh9xL4hkDPb2GgkiUxqvotuhBpdLptoiSnc8FsjFgv8mjshtSoHx6HjJa3GfA6dJAud4nYyarxq7EhzLYWqFYqf539Sjb3vCJvdGaHETrTQBwHRfWcgF79kHCmdmsBkUknZ5otKj25QccwUS7Pi6w1oRNS8YiX4ntecopmLwWunjTvXphXa6YCiW6pDo45iBZHH48byvKjcPkS7QzsT77S6cULGAyVHwcXRQLhbZRz2qwD1BG42FENzLDw5zDaLDpLzuN5E9PimqC2ZLE687JLPDa7AixVsrwAKQNEx6nWRCW5y8CoFJqbDASk2T3U9dg7QiAPLAJ25oDMVs3ZeMRGTDkTZapocg4SZBbJRvP1JHg5sYNQ8X1osKjakvVBf6zMaip6E3NFZWAw3G415H5Cb6TKXrh1W7Lc2HQ8D9NjZDE86dgoCSrFNNkhcJR3RGvdLxK3TnM5isBX2nY7zbLRSNkmS4YQRpRJeTyBPTBFFQUQnpoS8wpxfHZhhPSYF59mPZwDn8cCvJCNzish7HcBwptrB9TN6HBnBWS3RCdMY56gcjoFMwA4EGx5gxwF1875aRF6wNuVdtEvqQri6teA3ZnfMk66hrycFg714wWbjytYVF8HZ5mh1gZLir1mqLiSy5va4uGMN6BZdRPgSJ1rsEnBdPiyZ841vDKyPADubBS9keKN9YMQ5oCvpL5z36tb8ak1zBaJ7JbYoqzXmrGSojou5z2AhPJKvMrMBVDnMc2z8g4wmBE2AaUf5fAyWE5GiPrHyHAeMC6tebehfinTdYBuxSE1awwGgYevU2Ha14eGAMVfpxq7tZU8JoxBGjwLkkYYTKAxDPQAykpwxC2bw35sFv3WFWnFey6Fzaqb7ZRSj1'
    const codeB64 = extractCodeB64(creation)
    expect(codeB64).toEqual(LOTTERY_CODE_BYTES_BASE64)
    const { value, source } = readLotteryCodeBytesBase64()
    expect(value).toEqual(LOTTERY_CODE_BYTES_BASE64)
    expect(source === 'fallback' || source === 'env').toBeTruthy()
  })
})
