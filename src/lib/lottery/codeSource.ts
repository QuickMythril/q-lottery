// Env-first loader for Lottery code bytes with sensible fallbacks and status helpers
// Reads from Vite's import.meta.env when available, else falls back to process.env (tests), else bundled fallback.
import { LOTTERY_CODE_BYTES_BASE64 as FALLBACK } from './code'

function readFromImportMeta(): string | undefined {
  try {
    // @ts-ignore - import.meta may not exist in test environment
    const meta = import.meta
    // @ts-ignore
    const v = meta?.env?.VITE_LOTTERY_CODE_BYTES_BASE64
    return typeof v === 'string' && v.length > 0 ? v : undefined
  } catch {
    return undefined
  }
}

function readFromProcessEnv(): string | undefined {
  const v = (typeof process !== 'undefined' && process?.env?.VITE_LOTTERY_CODE_BYTES_BASE64) as string | undefined
  return typeof v === 'string' && v.length > 0 ? v : undefined
}

export function hasRealCodeBytes(b64: string | undefined): boolean {
  if (!b64) return false
  // Obvious placeholders
  if (/REPLACE/i.test(b64)) return false
  // Basic base64 sanity (not exhaustive)
  return /^[A-Za-z0-9+/=\n\r]+$/.test(b64) && b64.length > 24
}

export function readLotteryCodeBytesBase64(): { value: string | undefined; source: 'env' | 'fallback' | 'missing' } {
  const fromEnv = readFromImportMeta() ?? readFromProcessEnv()
  if (hasRealCodeBytes(fromEnv)) return { value: fromEnv, source: 'env' }
  if (hasRealCodeBytes(FALLBACK)) return { value: FALLBACK, source: 'fallback' }
  return { value: undefined, source: 'missing' }
}

export function codeBytesStatus() {
  const res = readLotteryCodeBytesBase64()
  return {
    hasBytes: !!res.value,
    source: res.source,
    reason: res.value ? undefined : 'No valid code bytes found in env or fallback.'
  }
}

export const LOTTERY_CODE_BYTES_STATUS = codeBytesStatus()
export const LOTTERY_CODE_BYTES = readLotteryCodeBytesBase64().value
