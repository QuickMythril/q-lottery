// src/features/discover/HistoryList.tsx
import { useCallback, useEffect, useMemo, useState } from 'react'
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter'
import { createUiEnricher } from './createUiEnricher'
import { getQortBalance } from '../../services/qortal/balance'
import { getBoundFetch } from '../../services/http/fetcher'
import { formatMinEntryQort, formatEndsAt } from './presenters'
import { getPrimaryName } from '../../services/qortal/names'

type Item = {
  atAddress: string
  name?: string
  minQort?: number
  status?: string
  failed?: boolean
  startedAt?: number
  endsAt?: number
  // derived
  creatorAddress?: string
  entries?: number
  potQort?: number
  payoutQort?: number
  winnerAddress?: string
  loadingDerived?: boolean
}

function useFetchJson() {
  const fetcher = useMemo(() => getBoundFetch(), [])
  return useMemo(() => {
    return async (path: string, params?: any) => {
      const url = path
      if (params) {
        const sp = new URLSearchParams()
        for (const [k, v] of Object.entries(params)) sp.set(k, String(v))
        const res = await fetcher(url + '?' + sp.toString())
        return res.json()
      }
      const res = await fetcher(url)
      return res.json()
    }
  }, [fetcher])
}

export function HistoryList() {
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [showFailed, setShowFailed] = useState(false)
  const [names, setNames] = useState<Record<string,string>>({})

  const fetchJson = useFetchJson()
  const enrichForUi = useMemo(() => createUiEnricher({ fetchJson, getBalance: getQortBalance }), [fetchJson])

  const ensureName = useCallback(async (addr?: string) => {
    if (!addr) return
    if (names[addr]) return
    const n = await getPrimaryName(addr)
    if (n) setNames(prev => ({ ...prev, [addr]: n }))
  }, [names])

  const load = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const adapter = new QortalNodeLotteryAdapter()
      const { items } = await adapter.listHistoricalLotteries({ limit: 500 })
      const base: Item[] = items.map((it: any) => ({
        atAddress: it.atAddress,
        name: it.name,
        minQort: it.minQort,
        status: it.status,
        failed: (it as any).failed === true,
        startedAt: it.startedAt,
        endsAt: it.endsAt,
        loadingDerived: true,
      }))
      // newest end time first
      base.sort((a, b) => (b.endsAt ?? 0) - (a.endsAt ?? 0))
      setItems(base)

      // sequentially enrich, update each card as it returns
      for (const it of base) {
        try {
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            cutoffTimestampMs: it.endsAt,
            windowStartMs: it.startedAt,
            windowEndMs: it.endsAt,
            fallbackMinQort: it.minQort,
          })
          setItems(prev => prev.map(p => p.atAddress === it.atAddress ? { ...p, ...derived, loadingDerived: false } : p))
          ensureName(derived.creatorAddress)
          ensureName(derived.winnerAddress)
        } catch {
          setItems(prev => prev.map(p => p.atAddress === it.atAddress ? { ...p, loadingDerived: false } : p))
        }
      }
    } catch (e:any) {
      setError(e?.message || String(e))
    } finally {
      setLoading(false)
    }
  }, [enrichForUi, ensureName])

  useEffect(() => { load() }, [load])

  const visible = items.filter(it => (showFailed ? true : !it.failed))

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={load} disabled={loading}>Refresh</button>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input type="checkbox" checked={showFailed} onChange={e => setShowFailed(e.currentTarget.checked)} />
          Show Failed
        </label>
        {loading && <span>Loading…</span>}
      </div>
      {error && <div style={{ color: 'crimson' }}>Error: {error}</div>}
      {!loading && !error && visible.length === 0 && <div>No historical lotteries.</div>}
      {visible.map((it) => {
        const status = it.failed ? 'Failed' : (it.status || 'Closed')
        const minDisplay = it.loadingDerived ? '...' : ((typeof it.minQort === 'number' && it.minQort > 0) ? formatMinEntryQort(it.minQort) : '—')
        const entriesDisplay = it.loadingDerived ? '...' : (typeof it.entries === 'number' ? it.entries : '—')
        const creatorDisplay = it.loadingDerived ? '...' : ((it.creatorAddress && names[it.creatorAddress]) ? names[it.creatorAddress] : (it.creatorAddress || '—'))
        const winnerDisplay = it.loadingDerived ? '...' : ((it.winnerAddress && names[it.winnerAddress]) ? names[it.winnerAddress] : (it.winnerAddress || '—'))
        const payoutDisplay = it.loadingDerived ? '...' : (typeof it.payoutQort === 'number' ? (it.payoutQort.toFixed(8).replace(/0+$/,'').replace(/\.$/,'')) : '—')
        return (
          <div key={it.atAddress} style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 8 }}>
            <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>{it.name || it.atAddress}</div>
            <div>Address: {it.atAddress}</div>
            <div>Creator: {creatorDisplay}</div>
            <div>Min entry: {minDisplay} QORT</div>
            <div>Entries: {entriesDisplay}</div>
            <div>Winner: {winnerDisplay}</div>
            <div>Payout: {payoutDisplay} QORT</div>
            <div>Ended: {formatEndsAt(it.endsAt)}</div>
            <div>Status: {status}</div>
          </div>
        )
      })}
    </div>
  )
}
