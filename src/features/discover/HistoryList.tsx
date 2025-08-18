// src/features/discover/HistoryList.tsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter'

type Item = {
  atAddress: string
  name?: string
  minQort?: number
  status?: string
  failed?: boolean
}

function getFixtures(enabled: boolean): Item[] {
  if (!enabled) return []
  return [{
    atAddress: 'AaQ3wTU81jGBsNfAVyKyc7TsHKLwo7sgfy',
    name: 'Qortal Lottery (fixture)',
    minQort: 5.2,
    status: 'ended',
    failed: false
  }]
}

export function HistoryList() {
  const fixturesEnabled = useMemo(() => {
    if (typeof window === 'undefined') return false
    const sp = new URLSearchParams(window.location.search)
    return sp.has('fixtures')
  }, [])

  const [items, setItems] = useState<Item[]>(getFixtures(fixturesEnabled))
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    const adapter = new QortalNodeLotteryAdapter({ baseUrl: '' })
    setLoading(true)
    setError(null)
    try {
      const data = await adapter.listHistoricalLotteries({ limit: 200 })
      const fromNode = (data.items as any) as Item[]
      const seeded = getFixtures(fixturesEnabled)
      const base = (fromNode.length === 0 && seeded.length ? seeded : fromNode)

      // Enrich with 'failed' by checking AT details
      const enriched = await Promise.all(base.map(async (it) => {
        try {
          const det = await adapter.getLotteryDetails(it.atAddress)
          const failed = (det as any)?.failed === true
          return { ...it, failed }
        } catch {
          return it
        }
      }))

      setItems(enriched)
    } catch (e: any) {
      setError(e?.message || String(e))
    } finally {
      setLoading(false)
    }
  }, [fixturesEnabled])

  useEffect(() => { load() }, [load])

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button type="button" onClick={load} disabled={loading}>Refresh</button>
        {loading && <span>Loading…</span>}
        {fixturesEnabled && <span style={{ fontSize: 12, color: '#6b7280' }}>(fixtures on)</span>}
      </div>
      {error && <div style={{ color: 'crimson' }}>Error: {error}</div>}
      {!loading && !error && items.length === 0 && <div>No historical lotteries.</div>}
      {items.map((it) => {
        const status = it.failed ? 'failed' : (it.status || 'unknown')
        return (
          <div key={it.atAddress} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 8 }}>
            <div style={{ fontWeight: 600 }}>{it.name || it.atAddress}</div>
            <div>Address: {it.atAddress}</div>
            <div>Min entry: {typeof it.minQort === 'number' ? it.minQort : '—'}</div>
            <div>Status: {status}</div>
          </div>
        )
      })}
    </div>
  )
}
