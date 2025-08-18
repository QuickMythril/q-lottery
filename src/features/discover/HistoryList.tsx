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
  const [showFailed, setShowFailed] = useState(false)

  const load = useCallback(async () => {
    setError(null); setLoading(true)
    try {
      const adapter = new QortalNodeLotteryAdapter({})
      const { items } = await adapter.listHistoricalLotteries({ limit: 500 })
      setItems(items as any)
    } catch (err: any) {
      setError(err?.message || String(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const failedCount = useMemo(() => items.filter(i => i.failed).length, [items])
  const visible = useMemo(() => items.filter(i => showFailed ? true : !i.failed), [items, showFailed])

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={load} disabled={loading}>Refresh</button>
        {!loading && !error && failedCount > 0 && (
          <button onClick={() => setShowFailed(v => !v)}>
            {showFailed ? 'Hide Failed' : `Show Failed (${failedCount})`}
          </button>
        )}
        {loading && <span>Loading…</span>}
      </div>
      {error && <div style={{ color: 'crimson' }}>Error: {error}</div>}
      {!loading && !error && visible.length === 0 && <div>No historical lotteries.</div>}
      {visible.map((it) => {
        const status = it.failed ? 'Failed' : (it.status || 'Closed')
        return (
          <div key={it.atAddress} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 8 }}>
            <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{it.name || it.atAddress}</div>
            <div>Address: {it.atAddress}</div>
            <div>Min entry: {typeof it.minQort === 'number' ? it.minQort : '—'}</div>
            <div>Status: {status}</div>
          </div>
        )
      })}
    </div>
  )
}
