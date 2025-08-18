import { useCallback, useEffect, useMemo, useState } from 'react'
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter'
import { createUiEnricher } from './createUiEnricher'
import { getQortBalance } from '../../services/qortal/balance'
import { getBoundFetch } from '../../services/http/fetcher'
import { formatMinEntryQort, formatEndsAt } from './presenters'
import { getUserAccount } from '../../lib/qortal'
import { getPrimaryName } from '../../services/qortal/names'

type Item = {
  atAddress: string
  name?: string
  minQort?: number
  status?: string
  startedAt?: number
  endsAt?: number
  // derived
  creatorAddress?: string
  entries?: number
  potQort?: number
  payoutQort?: number
  winnerAddress?: string
  userEntered?: boolean
  loadingDerived?: boolean
}

function useFetchJson() {
  const fetcher = useMemo(() => getBoundFetch(), [])
  return useMemo(() => {
    return async (path: string, params?: any) => {
      const url = path // relative to node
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

export function ActiveList() {
  const [items, setItems] = useState<Item[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [userAddr, setUserAddr] = useState<string | undefined>(undefined)
  const [names, setNames] = useState<Record<string,string>>({})

  const fetchJson = useFetchJson()
  const enrichForUi = useMemo(() => createUiEnricher({ fetchJson, getBalance: getQortBalance }), [fetchJson])

  useEffect(() => {
    let mounted = true
    getUserAccount().then((acc:any) => {
      const addr = acc?.address || acc?.address0 || acc?.address1
      if (mounted) setUserAddr(addr)
    }).catch(() => {})
    return () => { mounted = false }
  }, [])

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
      const list = await adapter.listActiveLotteries()
      const base: Item[] = list.map((it: any) => ({
        atAddress: it.atAddress,
        name: it.name,
        minQort: it.minQort,
        status: it.status,
        startedAt: it.startedAt,
        endsAt: it.endsAt,
        loadingDerived: true,
      }))
      // Show immediately
      setItems(base)
      // Enrich sequentially
      for (const it of base) {
        try {
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            userAddress: userAddr,
            fallbackMinQort: it.minQort,
            windowStartMs: it.startedAt,
            windowEndMs: it.endsAt,
          })
          setItems(prev => prev.map(p => p.atAddress === it.atAddress ? { ...p, ...derived, loadingDerived: false } : p))
          // resolve names for creator quickly
          ensureName(derived.creatorAddress)
        } catch {
          setItems(prev => prev.map(p => p.atAddress === it.atAddress ? { ...p, loadingDerived: false } : p))
        }
      }
    } catch (e:any) {
      setError(e?.message || String(e))
    } finally {
      setLoading(false)
    }
  }, [userAddr, enrichForUi, ensureName])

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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontWeight: 600 }}>{it.name || it.atAddress}</div>
            {it.userEntered && <span style={{ fontSize: 12, background: '#e0f2fe', padding: '2px 6px', borderRadius: 6 }}>You’re in</span>}
          </div>
          <div>Address: {it.atAddress}</div>
          <div>Creator: {it.loadingDerived ? '...' : (names[it.creatorAddress || ''] || it.creatorAddress || '—')}</div>
          <div>Min entry: {it.loadingDerived ? '...' : (typeof it.minQort === 'number' && it.minQort > 0 ? formatMinEntryQort(it.minQort) : '—')} QORT</div>
          <div>Entries: {it.loadingDerived ? '...' : (typeof it.entries === 'number' ? it.entries : '—')}</div>
          <div>Pot: {it.loadingDerived ? '...' : (typeof it.potQort === 'number' ? (it.potQort.toFixed(8).replace(/0+$/,'').replace(/\.$/,'')) : '—')} QORT</div>
          <div>Ends: {formatEndsAt(it.endsAt)}</div>
          <div>Status: {it.status || 'Open'}</div>
        </div>
      ))}
    </div>
  )
}
