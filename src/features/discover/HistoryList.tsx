import { useEffect, useState } from 'react'
import type { LotteryListItem } from '../../models/lottery'
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter'
import { InMemoryLotteryAdapter } from '../../services/chain/lotteryAdapter'

export function HistoryList() {
  const [items, setItems] = useState<LotteryListItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const base = (typeof import.meta !== 'undefined' ? (import.meta as any).env?.VITE_QORTAL_NODE_URL : '') ?? ''
    const adapter = base ? new QortalNodeLotteryAdapter({ baseUrl: base }) : new InMemoryLotteryAdapter({ history: [] })
    setLoading(true)
    adapter.listHistoricalLotteries({ limit: 100 })
      .then((r) => setItems(r.items))
      .catch((e) => setError(e?.message || String(e)))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div>Loading…</div>
  if (error) return <div style={{ color: 'crimson' }}>Error: {error}</div>
  if (items.length === 0) return <div>No historical lotteries.</div>

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      {items.map((it) => (
        <div key={it.atAddress} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 8 }}>
          <div style={{ fontWeight: 600 }}>{it.name}</div>
          <div>Address: {it.atAddress}</div>
          <div>Min entry: {it.minQort ?? '—'}</div>
          <div>Status: {it.status}</div>
        </div>
      ))}
    </div>
  )
}
