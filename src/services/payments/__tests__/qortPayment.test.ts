import { describe, it, expect, vi, beforeEach } from 'vitest'
import { sendQortExactAmount } from '../qortPayment'

// @ts-ignore: define global for test
declare const global: any

describe('sendQortExactAmount', () => {
  beforeEach(() => {
    // @ts-ignore
    global.qortalRequest = vi.fn(async (payload) => ({ ok: true, payload }))
  })
  it('calls qortalRequest with correct payload', async () => {
    const res = await sendQortExactAmount({ to: 'AT123', amountQort: 2.5 })
    expect(global.qortalRequest).toHaveBeenCalledTimes(1)
    const call = (global.qortalRequest as any).mock.calls[0][0]
    expect(call.action).toBe('SEND_QORT')
    expect(call.destinationAddress).toBe('AT123')
    expect(call.amount).toBe(2.5)
    expect(call.assetId).toBe(0)
    expect(res.ok).toBe(true)
  })
})
