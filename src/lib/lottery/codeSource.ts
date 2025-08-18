// src/lib/lottery/codeSource.ts
// Simplified loader: remove env override; always use bundled audited bytes.
// We keep the same exports to avoid wider churn in app/tests.

import FALLBACK from './code'

export type CodeSource = 'fallback' | 'missing'

export function hasRealCodeBytes(v?: string): boolean {
  if (!v) return false
  const s = v.trim()
  if (s.length < 4) return false // allow short base64 like 'QUJD'
  if (s.startsWith('REPLACE_')) return false
  return /^[A-Za-z0-9+/=_-]+$/.test(s)
}

export function readLotteryCodeBytesBase64(): { value?: string, source: CodeSource } {
  const value = hasRealCodeBytes(FALLBACK) ? FALLBACK : undefined
  return { value, source: value ? 'fallback' as const : 'missing' as const }
}

const read = readLotteryCodeBytesBase64()
export const LOTTERY_CODE_BYTES = read.value ?? null
export const LOTTERY_CODE_BYTES_STATUS = { source: read.source } as const

export default LOTTERY_CODE_BYTES
