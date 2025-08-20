// src/features/discover/HistoryList.tsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter';
import { createUiEnricher } from './createUiEnricher';
import { getQortBalance } from '../../services/qortal/balance';
import { getBoundFetch } from '../../services/http/fetcher';
import { formatMinEntryQort, formatEndsAt } from './presenters';
import { getPrimaryName } from '../../services/qortal/names';

type Item = {
  atAddress: string;
  name?: string;
  description?: string;
  tags?: string[];
  minQort?: number;
  status?: string;
  failed?: boolean;
  startedAt?: number;
  endsAt?: number;
  // derived
  creatorAddress?: string;
  entries?: number;
  potQort?: number;
  payoutQort?: number;
  winnerAddress?: string;
};

function useFetchJson() {
  const fetcherRef = useMemo(() => getBoundFetch(), []);
  return useMemo(() => {
    return async (path: string, params?: any) => {
      const url = path;
      if (params) {
        const sp = new URLSearchParams();
        for (const [k, v] of Object.entries(params)) sp.set(k, String(v));
        return fetcherRef(url + '?' + sp.toString());
      }
      return fetcherRef(url);
    };
  }, [fetcherRef]);
}

export function HistoryList() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [showFailed, setShowFailed] = useState(false);

  const fetchJson = useFetchJson();
  const enrichForUi = useMemo(
    () =>
      createUiEnricher({
        fetchJson: async (path, params) => {
          const res = await fetchJson(path, params);
          const json = await (res as any).json();
          return json;
        },
        getBalance: getQortBalance,
      }),
    [fetchJson]
  );

  const ensureName = useCallback(
    async (addr?: string) => {
      if (!addr) return;
      if (names[addr]) return;
      const n = await getPrimaryName(addr);
      if (n) setNames((prev) => ({ ...prev, [addr]: n }));
    },
    [names]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const adapter = new QortalNodeLotteryAdapter();
      const { items } = await adapter.listHistoricalLotteries({ limit: 500 });
      const base: Item[] = items.map((it: any) => ({
        atAddress: it.atAddress,
        name: it.name,
        minQort: it.minQort,
        status: it.status,
        failed: (it as any).failed === true,
        startedAt: it.startedAt,
        endsAt: it.endsAt,
      }));
      base.sort((a, b) => (b.endsAt || 0) - (a.endsAt || 0));
      setItems(base);
      setLoading(false);
      for (const it of base) {
        try {
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            cutoffTimestampMs: it.endsAt ?? Number.MAX_SAFE_INTEGER,
          });
          ensureName(derived.creatorAddress);
          ensureName(derived.winnerAddress);
          // Fetch DEPLOY_AT metadata
          let metaName: string | undefined;
          let metaDesc: string | undefined;
          let metaTags: string[] | undefined;
          try {
            const metaRes = await fetchJson('/transactions/search', {
              address: it.atAddress,
              confirmationStatus: 'CONFIRMED',
              limit: 0,
            });
            const metaJson: any = await (metaRes as any).json();
            const arr: any[] = Array.isArray(metaJson?.transactions)
              ? metaJson.transactions
              : Array.isArray(metaJson)
                ? metaJson
                : [];
            const deploy = arr.find((t: any) => t?.type === 'DEPLOY_AT');
            if (deploy) {
              if (deploy.name) metaName = String(deploy.name);
              if (deploy.description) metaDesc = String(deploy.description);
              if (Array.isArray(deploy.tags)) metaTags = deploy.tags;
              else if (typeof deploy.tags === 'string')
                metaTags = String(deploy.tags)
                  .split(',')
                  .map((s: string) => s.trim())
                  .filter(Boolean);
            }
          } catch {}

          setItems((prev) =>
            prev.map((p) =>
              p.atAddress === it.atAddress ? { ...p, ...derived } : p
            )
          );
          if (metaName || metaDesc || metaTags) {
            setItems((prev) =>
              prev.map((p) =>
                p.atAddress === it.atAddress
                  ? {
                      ...p,
                      name: metaName || p.name,
                      description: metaDesc || p.description,
                      tags: metaTags || p.tags,
                    }
                  : p
              )
            );
          }
        } catch {}
      }
    } catch (e: any) {
      setError(e?.message || String(e));
      setLoading(false);
    }
  }, [enrichForUi, ensureName]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = items.filter((it) => (showFailed ? true : !it.failed));

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={load} disabled={loading}>
          Refresh
        </button>
        <span>Historical: {items.length}</span>
        <span>Failed: {items.filter((x) => x.failed).length}</span>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            type="checkbox"
            checked={showFailed}
            onChange={(e) => setShowFailed(e.currentTarget.checked)}
          />
          Show Failed
        </label>
        {loading && <span>Loading…</span>}
      </div>
      {error && <div style={{ color: 'crimson' }}>Error: {error}</div>}
      {!loading && !error && visible.length === 0 && (
        <div>No historical lotteries.</div>
      )}
      {visible.map((it) => {
        const status = it.failed ? 'Failed' : it.status || 'Closed';
        const creator =
          it.creatorAddress && names[it.creatorAddress]
            ? names[it.creatorAddress]
            : it.creatorAddress || '—';
        const winner =
          it.winnerAddress && names[it.winnerAddress]
            ? names[it.winnerAddress]
            : it.winnerAddress || '—';
        return (
          <div
            key={it.atAddress}
            style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 8 }}
          >
            <div style={{ fontWeight: 600, textTransform: 'capitalize' }}>
              {it.name || it.atAddress}
            </div>
            {it.description && (
              <div style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>
                {it.description}
              </div>
            )}
            <div>Address: {it.atAddress}</div>
            <div>Creator: {creator}</div>
            <div>
              Min entry:{' '}
              {typeof it.minQort === 'number'
                ? formatMinEntryQort(it.minQort)
                : '—'}{' '}
              QORT
            </div>
            <div>
              Entries: {typeof it.entries === 'number' ? it.entries : '—'}
            </div>
            <div>Winner: {winner}</div>
            <div>
              Payout:{' '}
              {typeof it.payoutQort === 'number'
                ? it.payoutQort.toFixed(8).replace(/0+$/, '').replace(/\.$/, '')
                : '—'}{' '}
              QORT
            </div>
            <div>Ended: {formatEndsAt(it.endsAt)}</div>
            <div>Status: {status}</div>
            {it.tags && it.tags.length > 0 && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                Tags: {it.tags.join(', ')}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
