// src/lib/lottery/codeSource.ts
import FALLBACK from './code'

export type CodeSource = 'env' | 'fallback' | 'missing'

export function hasRealCodeBytes(v?: string): boolean {
  if (!v) return false
  const s = v.trim()
  if (s.length < 4) return false // allow short base64 like 'QUJD' (ABC)
  if (s.startsWith('REPLACE_')) return false
  // accept base64-ish strings
  return /^[A-Za-z0-9+/=_-]+$/.test(s)
}

export function readLotteryCodeBytesBase64(): { value?: string, source: CodeSource } {
  const envVal = (import.meta as any).env?.VITE_LOTTERY_CODE_BYTES_BASE64 ?? (typeof process !== 'undefined' ? (process as any).env?.VITE_LOTTERY_CODE_BYTES_BASE64 : undefined)
  if (hasRealCodeBytes(envVal)) {
    return { value: envVal, source: 'env' }
  }
  if (hasRealCodeBytes(FALLBACK)) {
    return { value: FALLBACK, source: 'fallback' }
  }
  return { source: 'missing' }
}

const read = readLotteryCodeBytesBase64()
export const LOTTERY_CODE_BYTES = read.value ?? null
export const LOTTERY_CODE_BYTES_STATUS = { source: read.source } as const

export default LOTTERY_CODE_BYTES
