import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock the fallback to a placeholder so we can detect 'missing' when env is empty
vi.mock('../code', () => ({
  LOTTERY_CODE_BYTES_BASE64: 'REPLACE_WITH_BASE64'
}))

// Import after mocks
import { readLotteryCodeBytesBase64, hasRealCodeBytes } from '../codeSource'

describe('codeSource env-first loader', () => {
  beforeEach(() => {
    delete (process.env as any).VITE_LOTTERY_CODE_BYTES_BASE64
  })

  it('returns missing when neither env nor fallback are valid', () => {
    const { value, source } = readLotteryCodeBytesBase64()
    expect(value).toBeUndefined()
    expect(source).toBe('missing')
  })

  it('prefers env when present and looks like real base64', () => {
    process.env.VITE_LOTTERY_CODE_BYTES_BASE64 = 'QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo=' // "ABCDEFGHIJKLMNOPQRSTUVWXYZ" base64
    const { value, source } = readLotteryCodeBytesBase64()
    expect(source).toBe('env')
    expect(typeof value).toBe('string')
    expect((value || '').length).toBeGreaterThan(10)
  })

  it('hasRealCodeBytes rejects placeholders', () => {
    expect(hasRealCodeBytes('REPLACE_ABC')).toBe(false)
    expect(hasRealCodeBytes('')).toBe(false)
    expect(hasRealCodeBytes(undefined as any)).toBe(false)
  })
})
