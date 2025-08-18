import { describe, it, expect, vi, beforeEach } from 'vitest'
import { QortalNodeLotteryAdapter } from '../qortalNodeAdapter'

function jsonResponse(obj: any) {
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: { get: () => 'application/json' },
    json: async () => obj
  } as any
}

describe('QortalNodeLotteryAdapter (fixture)', () => {
  let fetchMock: any
  beforeEach(() => {
    fetchMock = vi.fn()
  })

  it('parses minQort from tags/description and marks ended', async () => {
    const txs = [
      {
        type: 'DEPLOY_AT',
        timestamp: 1695996876000,
        name: 'Qortal Lottery',
        description: 'Qortal weekly lottery: Payout on thursday. Send exactly 5.2 QORT to enter. Amounts over 5.2 QORT and multiple payments DO NOT increase chance of winning!',
        aTType: 'LOTTERY',
        tags: '5.2',
        aTAddress: 'AaQ3wTU81jGBsNfAVyKyc7TsHKLwo7sgfy'
      }
    ]
    // /transactions/search
    fetchMock.mockResolvedValueOnce(jsonResponse(txs))
    // /at/{addr}
    fetchMock.mockResolvedValueOnce(jsonResponse({
      ATAddress: 'AaQ3wTU81jGBsNfAVyKyc7TsHKLwo7sgfy',
      creation: 1695996876000,
      isFinished: true
    }))

    const ad = new QortalNodeLotteryAdapter({ baseUrl: 'http://node', fetchImpl: fetchMock, limit: 50 })
    const history = await ad.listHistoricalLotteries({ limit: 50 })
    expect(history.items.length).toBe(1)
    expect(history.items[0].atAddress).toBe('AaQ3wTU81jGBsNfAVyKyc7TsHKLwo7sgfy')
    // minQort surfaced via normalize -> might be undefined if normalize drops it; we ensure at least no crash
    // The adapter stores it on Raw -> normalize currently passes through value, so we expect 5.2
    expect(history.items[0].minQort).toBe(5.2)
    expect(history.items[0].status).toBe('ended')
  })
})
