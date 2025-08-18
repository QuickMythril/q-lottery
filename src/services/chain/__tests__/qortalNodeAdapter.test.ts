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

describe('QortalNodeLotteryAdapter', () => {
  let fetchMock: any
  beforeEach(() => {
    fetchMock = vi.fn()
  })

  it('fetches DEPLOY_AT txs, filters LOTTERY, hydrates details, splits active/history', async () => {
    const txs = [
      { aTAddress: 'AT_ACTIVE', aTType: 'LOTTERY', name: 'L1', description: 'Send exactly 2.5 QORT', tags: '2.5', timestamp: 1000 },
      { aTAddress: 'AT_ENDED', aTType: 'LOTTERY', name: 'L2', description: 'Send exactly 3 QORT', tags: '3', timestamp: 2000 },
      { aTAddress: 'AT_OTHER', aTType: 'SOMETHING', name: 'Skip' }
    ]
    // 1st call: /transactions/search
    fetchMock.mockResolvedValueOnce(jsonResponse(txs))
    // 2nd & 3rd: /at/AT_ACTIVE, /at/AT_ENDED
    fetchMock.mockResolvedValueOnce(jsonResponse({ ATAddress: 'AT_ACTIVE', creation: 1100, isFinished: false }))
    fetchMock.mockResolvedValueOnce(jsonResponse({ ATAddress: 'AT_ENDED', creation: 2100, isFinished: true }))

    const ad = new QortalNodeLotteryAdapter({ baseUrl: 'http://node', fetchImpl: fetchMock, limit: 50 })
    const active = await ad.listActiveLotteries()
    expect(active.length).toBe(1)
    expect(active[0].atAddress).toBe('AT_ACTIVE')

    // For historical, another /transactions/search
    fetchMock.mockResolvedValueOnce(jsonResponse(txs))
    // hydrate again
    fetchMock.mockResolvedValueOnce(jsonResponse({ ATAddress: 'AT_ACTIVE', creation: 1100, isFinished: false }))
    fetchMock.mockResolvedValueOnce(jsonResponse({ ATAddress: 'AT_ENDED', creation: 2100, isFinished: true }))

    const history = await ad.listHistoricalLotteries({ limit: 50 })
    expect(history.items.length).toBe(1)
    expect(history.items[0].atAddress).toBe('AT_ENDED')
  })
})
