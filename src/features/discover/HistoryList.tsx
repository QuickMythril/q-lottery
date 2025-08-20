// src/features/discover/HistoryList.tsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter';
import { createUiEnricher } from './createUiEnricher';
import { getQortBalance } from '../../services/qortal/balance';
import { getBoundFetch } from '../../services/http/fetcher';
import { formatMinEntryQort, formatEndsLong, formatStatus } from './presenters';
import { formatQortList, formatQortFull } from '../../lib/format/amount';
import { getPrimaryName } from '../../services/qortal/names';
import { TtlCache } from '../../services/cache/ttlCache';
import { runWithConcurrency } from '../../services/async/semaphore';
import { Alert, Button, Chip, Skeleton, Tooltip } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LotteryCard, { LotteryCardHeader } from '../../components/LotteryCard';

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
  const nameCacheRef = useMemo(() => new TtlCache<string, string | undefined>(10 * 60_000), []);
  const deployCacheRef = useMemo(
    () => new TtlCache<string, { name?: string; description?: string; tags?: string[] }>(5 * 60_000),
    []
  );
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
      const n = await nameCacheRef.getOrFetch(addr, () => getPrimaryName(addr));
      if (n) setNames((prev) => ({ ...prev, [addr]: n }));
    },
    [names, nameCacheRef]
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
      await runWithConcurrency(base, 4, async (it) => {
        try {
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            cutoffTimestampMs: it.endsAt ?? Number.MAX_SAFE_INTEGER,
          });
          ensureName(derived.creatorAddress);
          ensureName(derived.winnerAddress);
          // Fetch DEPLOY_AT metadata (cached)
          let metaName: string | undefined;
          let metaDesc: string | undefined;
          let metaTags: string[] | undefined;
          try {
            const meta = await deployCacheRef.getOrFetch(it.atAddress, async () => {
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
              if (!deploy) return {} as any;
              const tgs: string[] = Array.isArray(deploy.tags)
                ? deploy.tags
                : typeof deploy.tags === 'string'
                  ? String(deploy.tags)
                      .split(',')
                      .map((s: string) => s.trim())
                      .filter(Boolean)
                  : [];
              return {
                name: deploy.name ? String(deploy.name) : undefined,
                description: deploy.description ? String(deploy.description) : undefined,
                tags: tgs,
              };
            });
            metaName = meta.name; metaDesc = meta.description; metaTags = meta.tags;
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
      });
    } catch (e: any) {
      setError(e?.message || String(e));
      setLoading(false);
    }
  }, [enrichForUi, ensureName, deployCacheRef, fetchJson]);

  useEffect(() => {
    load();
  }, [load]);

  const visible = items.filter((it) => (showFailed ? true : !it.failed));

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button variant="outlined" size="small" onClick={load} disabled={loading}>
          Refresh
        </Button>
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
      {error && <Alert severity="error">{String(error)}</Alert>}
      {loading && !error && (
        <>
          {Array.from({ length: 4 }).map((_, i) => (
            <LotteryCard key={i}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Skeleton variant="text" width="40%" height={22} />
                <Skeleton variant="rounded" width={80} height={28} />
              </div>
              <Skeleton variant="text" width="80%" height={18} />
              <Skeleton variant="text" width="60%" height={16} />
            </LotteryCard>
          ))}
        </>
      )}
      {!loading && !error && visible.length === 0 && (
        <Alert severity="info">No historical lotteries.</Alert>
      )}
      {visible.map((it) => {
        const status = formatStatus(it.status, it.failed);
        const creator =
          it.creatorAddress && names[it.creatorAddress]
            ? names[it.creatorAddress]
            : it.creatorAddress || '—';
        const winner =
          it.winnerAddress && names[it.winnerAddress]
            ? names[it.winnerAddress]
            : it.winnerAddress || '—';
        const missing: string[] = [];
        if (!it.creatorAddress) missing.push('creator');
        if (typeof it.entries !== 'number') missing.push('entries');
        if (typeof it.payoutQort !== 'number') missing.push('payout');
        if (!it.tags || it.tags.length === 0) missing.push('tags');
        const hasGaps = missing.length > 0;
        return (
          <LotteryCard key={it.atAddress}>
            <LotteryCardHeader
              title={
                <>
                  <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>
                    {it.name || it.atAddress}
                  </span>
                  {hasGaps && (
                    <Tooltip title={`Some details are still loading: ${missing.join(', ')}`}>
                      <InfoOutlinedIcon fontSize="small" sx={{ color: '#64748b' }} />
                    </Tooltip>
                  )}
                </>
              }
            />
            {it.description && (
              <div style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>
                {it.description}
              </div>
            )}
            <div>
              Address:{' '}
              <Tooltip title={it.atAddress}>
                <span>{it.atAddress}</span>
              </Tooltip>
            </div>
            <div>
              Creator:{' '}
              {it.creatorAddress ? (
                <Tooltip title={it.creatorAddress}>
                  <span>{creator}</span>
                </Tooltip>
              ) : (
                creator
              )}
            </div>
            <div>
              Minimum Entry:{' '}
              {typeof it.minQort === 'number'
                ? formatMinEntryQort(it.minQort)
                : '—'}{' '}
              QORT
            </div>
            <div>
              Entries: {typeof it.entries === 'number' ? it.entries : '—'}
            </div>
            <div>
              Winner:{' '}
              {it.winnerAddress ? (
                <Tooltip title={it.winnerAddress}>
                  <span>{winner}</span>
                </Tooltip>
              ) : (
                winner
              )}
            </div>
            <div title={formatQortFull(it.payoutQort)}>
              Payout: {formatQortList(it.payoutQort)} QORT
            </div>
            <div>Ended: {formatEndsLong(it.endsAt)}</div>
            <div>
              Status:{' '}
              <Chip
                size="small"
                label={status}
                color={
                  status === 'Active'
                    ? 'success'
                    : status === 'Open'
                    ? 'info'
                    : status === 'Failed'
                    ? 'error'
                    : 'default'
                }
                variant={status === 'Ended' ? 'outlined' : 'filled'}
              />
            </div>
            {it.tags && it.tags.length > 0 && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                Tags: {it.tags.join(', ')}
              </div>
            )}
          </LotteryCard>
        );
      })}
    </div>
  );
}
