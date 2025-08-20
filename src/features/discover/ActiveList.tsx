// src/features/discover/ActiveList.tsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter';
import { createUiEnricher } from './createUiEnricher';
import { getQortBalance } from '../../services/qortal/balance';
import { getBoundFetch } from '../../services/http/fetcher';
import { formatMinEntryQort, formatEndsAt } from './presenters';
import {
  decodeLotteryDataSegment,
  atomsToQort,
} from '../../services/lottery/decoder';
import { getUserAccount } from '../../lib/qortal';
import { getPrimaryName } from '../../services/qortal/names';
import { enterLottery } from '../../services/lottery/enter';

type Item = {
  atAddress: string;
  name?: string;
  description?: string;
  tags?: string[];
  minQort?: number;
  status?: string;
  startedAt?: number;
  endsAt?: number;
  // derived
  creatorAddress?: string;
  entries?: number;
  potQort?: number;
  payoutQort?: number;
  winnerAddress?: string;
  userEntered?: boolean;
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

export function ActiveList(props: { onLoaded?: () => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [userAddr, setUserAddr] = useState<string | undefined>(undefined);
  const [enterBusy, setEnterBusy] = useState<Record<string, boolean>>({});
  const [enterErr, setEnterErr] = useState<Record<string, string | undefined>>({});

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

  useEffect(() => {
    let mounted = true;
    getUserAccount()
      .then((acc: any) => {
        const addr = acc?.address || acc?.address0 || acc?.address1;
        if (mounted) setUserAddr(addr);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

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
      const list = await adapter.listActiveLotteries();
      const baseItems: Item[] = list.map((it: any) => ({
        atAddress: it.atAddress,
        name: it.name,
        minQort: it.minQort,
        status: it.status,
        startedAt: it.startedAt,
        endsAt: it.endsAt,
      }));
      baseItems.sort(
        (a, b) =>
          (b.endsAt || b.startedAt || 0) - (a.endsAt || a.startedAt || 0)
      );
      setItems(baseItems);
      setLoading(false);
      for (const it of baseItems) {
        try {
          // Derive creator/entries/pot/winner
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            cutoffTimestampMs: Number.MAX_SAFE_INTEGER,
            userAddress: userAddr,
          });
          ensureName(derived.creatorAddress);
          ensureName(derived.winnerAddress);
          // Try to compute the active end time and minimum entry from AT data segment
          let endsAtFromData: number | undefined = undefined;
          let minQortFromData: number | undefined = undefined;
          try {
            const res = await fetchJson(`/at/${it.atAddress}/data`);
            const buf = await (res as any).arrayBuffer();
            const decoded = decodeLotteryDataSegment(buf);
            const sleepMins = decoded.sleepMinutes;
            minQortFromData = atomsToQort(decoded.minimumAmountAtoms);
            const hasStart =
              typeof it.startedAt === 'number' && Number.isFinite(it.startedAt);
            if (hasStart && sleepMins > 0) {
              endsAtFromData = it.startedAt! + sleepMins * 60_000;
            }
          } catch {}
          // Fetch DEPLOY_AT metadata for name/description/tags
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
              p.atAddress === it.atAddress
                ? {
                    ...p,
                    ...derived,
                    minQort:
                      typeof minQortFromData === 'number' &&
                      Number.isFinite(minQortFromData) &&
                      minQortFromData > 0
                        ? minQortFromData
                        : p.minQort,
                    endsAt: endsAtFromData ?? p.endsAt,
                    name: metaName || p.name,
                    description: metaDesc || p.description,
                    tags: metaTags || p.tags,
                  }
                : p
            )
          );
        } catch {}
      }
      props.onLoaded?.();
    } catch (e: any) {
      setError(e?.message || String(e));
      setLoading(false);
    }
  }, [userAddr, enrichForUi, ensureName, fetchJson, props]);

  useEffect(() => {
    load();
  }, [load]);

  const onEnter = useCallback(
    async (it: Item) => {
      if (!it?.atAddress) return;
      const amt = typeof it.minQort === 'number' ? it.minQort : undefined;
      if (!amt || amt <= 0) {
        setEnterErr((prev) => ({ ...prev, [it.atAddress]: 'Unknown entry amount' }));
        return;
      }
      setEnterErr((prev) => ({ ...prev, [it.atAddress]: undefined }));
      setEnterBusy((prev) => ({ ...prev, [it.atAddress]: true }));
      try {
        await enterLottery({
          atAddress: it.atAddress,
          minQort: amt,
          memo: 'Q-Lottery entry',
        });
        // Optimistically mark as entered
        setItems((prev) =>
          prev.map((p) =>
            p.atAddress === it.atAddress ? { ...p, userEntered: true } : p
          )
        );
      } catch (e: any) {
        const msg = e?.message || String(e);
        setEnterErr((prev) => ({ ...prev, [it.atAddress]: msg }));
      } finally {
        setEnterBusy((prev) => ({ ...prev, [it.atAddress]: false }));
      }
    },
    []
  );

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button onClick={load} disabled={loading}>
          Refresh
        </button>
        <span>Active: {items.length}</span>
        {loading && <span>Loading…</span>}
      </div>
      {error && <div style={{ color: 'crimson' }}>Error: {error}</div>}
      {!loading && !error && items.length === 0 && (
        <div>No active lotteries.</div>
      )}
      {items.map((it) => {
        const creator =
          it.creatorAddress && names[it.creatorAddress]
            ? names[it.creatorAddress]
            : it.creatorAddress || '—';
        const busy = !!enterBusy[it.atAddress];
        const canEnter =
          !busy &&
          !it.userEntered &&
          (it.status !== 'ended') &&
          typeof it.minQort === 'number' &&
          it.minQort > 0;
        return (
          <div
            key={it.atAddress}
            style={{ border: '1px solid #e5e7eb', borderRadius: 8, padding: 8 }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ fontWeight: 600 }}>{it.name || it.atAddress}</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {it.userEntered && (
                  <span
                    style={{
                      fontSize: 12,
                      background: '#e0f2fe',
                      padding: '2px 6px',
                      borderRadius: 6,
                    }}
                  >
                    You’re in
                  </span>
                )}
                <button
                  onClick={() => onEnter(it)}
                  disabled={!canEnter}
                  title={
                    it.userEntered
                      ? 'Already entered'
                      : typeof it.minQort !== 'number' || it.minQort <= 0
                        ? 'Unknown entry amount'
                        : busy
                          ? 'Sending…'
                          : 'Send exact amount to enter'
                  }
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: '1px solid #cbd5e1',
                    background: canEnter ? '#10b981' : '#e2e8f0',
                    color: canEnter ? 'white' : '#475569',
                    cursor: canEnter ? 'pointer' : 'not-allowed',
                    fontSize: 13,
                  }}
                >
                  {busy ? 'Sending…' : 'Enter'}
                </button>
              </div>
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
            {enterErr[it.atAddress] && (
              <div style={{ color: 'crimson', fontSize: 12, marginTop: 4 }}>
                {enterErr[it.atAddress]}
              </div>
            )}
            <div>
              Entries: {typeof it.entries === 'number' ? it.entries : '—'}
            </div>
            <div>
              Pot:{' '}
              {typeof it.potQort === 'number'
                ? it.potQort.toFixed(8).replace(/0+$/, '').replace(/\.$/, '')
                : '—'}{' '}
              QORT
            </div>
            <div>Ends: {formatEndsAt(it.endsAt)}</div>
            <div>
              Status:{' '}
              {it.status && it.status !== 'unknown' ? it.status : 'Open'}
            </div>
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
