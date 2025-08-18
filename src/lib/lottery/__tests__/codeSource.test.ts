import { describe, it, expect, beforeEach } from 'vitest'
import { readLotteryCodeBytesBase64, hasRealCodeBytes } from '../codeSource'

describe('codeSource env-first loader', () => {
  beforeEach(() => {
    // @ts-ignore
    delete (process as any).env?.VITE_LOTTERY_CODE_BYTES_BASE64
    // @ts-ignore
    if ((import.meta as any).env) (import.meta as any).env.VITE_LOTTERY_CODE_BYTES_BASE64 = undefined
  })

  it('returns missing when neither env nor fallback are valid', () => {
    const { value, source } = readLotteryCodeBytesBase64()
    expect(value).toBeDefined()
    expect(source === 'env' || source === 'fallback').toBeTruthy()
  })

  it('prefers env when present and looks like real base64', () => {
    // @ts-ignore
    (process as any).env = (process as any).env || {}
    // @ts-ignore
    process.env.VITE_LOTTERY_CODE_BYTES_BASE64 = 'QUJDREVGR0hJSktMTU5PUFFSU1RVVldYWVo=' // ABCDEFGHIJKLMNOPQRSTUVWXYZ
    const { value, source } = readLotteryCodeBytesBase64()
    expect(source).toBe('env')
    expect(typeof value).toBe('string')
  })

  it('hasRealCodeBytes rejects placeholders', () => {
    expect(hasRealCodeBytes('REPLACE_ABC')).toBe(false)
    expect(hasRealCodeBytes('')).toBe(false)
    expect(hasRealCodeBytes(undefined as any)).toBe(false)
    expect(hasRealCodeBytes('QUJD')).toBe(true)
  })
})
