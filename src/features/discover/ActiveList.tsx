import { useCallback, useEffect, useState } from 'react'
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter'

type Item = {
  atAddress: string
  name?: string
  minQort?: number
  status?: string
}

export function ActiveList() {
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setError(null); setLoading(true)
    try {
      const adapter = new QortalNodeLotteryAdapter({})
      const arr = await adapter.listActiveLotteries()
      setItems(arr as any)
    } catch (err: any) {
      setError(err?.message || String(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={load} disabled={loading}>Refresh</button>
        {loading && <span>Loading…</span>}
      </div>
      {error && <div style={{ color: 'crimson' }}>Error: {error}</div>}
      {!loading && !error && items.length === 0 && <div>No active lotteries.</div>}
      {items.map((it) => (
        <div key={it.atAddress} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 8 }}>
          <div style={{ fontWeight: 600 }}>{it.name || it.atAddress}</div>
          <div>Address: {it.atAddress}</div>
          <div>Min entry: {typeof it.minQort === 'number' ? it.minQort : '—'}</div>
          <div>Status: {it.status || 'Open'}</div>
        </div>
      ))}
    </div>
  )
}
