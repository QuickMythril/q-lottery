// src/features/discover/ActiveList.tsx
import { useCallback, useEffect, useMemo, useState } from 'react';
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter';
import { createUiEnricher } from './createUiEnricher';
import { getQortBalance } from '../../services/qortal/balance';
import { getBoundFetch } from '../../services/http/fetcher';
import { formatMinEntryQort, formatEndsLong, formatStatus } from './presenters';
import { formatQortList, formatQortFull } from '../../lib/format/amount';
import { createCoreSearch } from '../../services/chain/coreSearch';
import { canEnterLottery } from '../../services/lottery/enter';
import {
  decodeLotteryDataSegment,
  atomsToQort,
} from '../../services/lottery/decoder';
import { getUserAccount } from '../../lib/qortal';
import { getPrimaryName } from '../../services/qortal/names';
import { runWithConcurrency } from '../../services/async/semaphore';
import { TtlCache } from '../../services/cache/ttlCache';
import { enterLottery } from '../../services/lottery/enter';
import { toast } from '../../components/Toaster';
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
  // Caches: names (10m), deploy metadata (5m)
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
      await runWithConcurrency(baseItems, 4, async (it) => {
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
          // Fetch DEPLOY_AT metadata for name/description/tags (cached)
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
      });
      props.onLoaded?.();
    } catch (e: any) {
      setError(e?.message || String(e));
      setLoading(false);
    }
  }, [userAddr, enrichForUi, ensureName, fetchJson, props, deployCacheRef]);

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
      // Pre-flight: check has not already entered using live payments
      try {
        const jsonFetcher = async (path: string, params?: any) => {
          const res = await fetchJson(path, params);
          return (res as any).json();
        };
        const core = createCoreSearch(jsonFetcher);
        const cutoff = it.endsAt ?? Number.MAX_SAFE_INTEGER;
        if (!userAddr) {
          setEnterErr((prev) => ({ ...prev, [it.atAddress]: 'Please authenticate in Qortal Hub' }));
          return;
        }
        const check = await canEnterLottery({
          userAddress: userAddr,
          atAddress: it.atAddress,
          minQort: amt,
          cutoffTimestampMs: cutoff,
          listIncomingPayments: core.listIncomingPayments,
        });
        if (!check.ok) {
          setEnterErr((prev) => ({ ...prev, [it.atAddress]: check.reason || 'Cannot enter' }));
          return;
        }
      } catch (e: any) {
        // Non-fatal: allow user to attempt entry, but inform
        setEnterErr((prev) => ({ ...prev, [it.atAddress]: e?.message || String(e) }));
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
        toast('Entry sent. You’re in.', 'success');
      } catch (e: any) {
        const msg = e?.message || String(e);
        setEnterErr((prev) => ({ ...prev, [it.atAddress]: msg }));
        toast(msg, 'error');
      } finally {
        setEnterBusy((prev) => ({ ...prev, [it.atAddress]: false }));
      }
    },
    []
  );

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button variant="outlined" size="small" onClick={load} disabled={loading}>
          Refresh
        </Button>
        <span>Active: {items.length}</span>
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
      {!loading && !error && items.length === 0 && (
        <Alert severity="info">No active lotteries.</Alert>
      )}
      {items.map((it) => {
        const creator =
          it.creatorAddress && names[it.creatorAddress]
            ? names[it.creatorAddress]
            : it.creatorAddress || '—';
        const busy = !!enterBusy[it.atAddress];
        const now = Date.now();
        const windowClosed =
          it.status === 'ended' || (typeof it.endsAt === 'number' && it.endsAt < now);
        const unauth = !userAddr;
        const minUnknown = !(typeof it.minQort === 'number' && it.minQort > 0);
        const canEnter =
          !busy &&
          !it.userEntered &&
          !windowClosed &&
          !minUnknown &&
          !unauth;
        const missing: string[] = [];
        if (!it.creatorAddress) missing.push('creator');
        if (typeof it.entries !== 'number') missing.push('entries');
        if (typeof it.potQort !== 'number') missing.push('pot');
        if (!it.tags || it.tags.length === 0) missing.push('tags');
        const hasGaps = missing.length > 0;
        return (
          <LotteryCard key={it.atAddress}>
            <LotteryCardHeader
              title={
                <>
                  <div style={{ fontWeight: 600 }}>{it.name || it.atAddress}</div>
                  {hasGaps && (
                    <Tooltip title={`Some details are still loading: ${missing.join(', ')}`}>
                      <InfoOutlinedIcon fontSize="small" sx={{ color: '#64748b' }} />
                    </Tooltip>
                  )}
                </>
              }
              actions={
                <>
                  {it.userEntered && <Chip size="small" color="success" label="You’re in" />}
                  <Button
                    onClick={() => onEnter(it)}
                    disabled={!canEnter}
                    title={
                      it.userEntered
                        ? 'Already entered'
                        : windowClosed
                          ? 'Window closed'
                          : minUnknown
                            ? 'Unknown entry amount'
                            : unauth
                              ? 'Please authenticate in Qortal Hub'
                              : busy
                                ? 'Sending…'
                                : 'Send exact amount to enter'
                    }
                    variant="contained"
                    color="success"
                    size="small"
                  >
                    {busy ? 'Sending…' : 'Enter'}
                  </Button>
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
            {enterErr[it.atAddress] && (
              <div style={{ color: 'crimson', fontSize: 12, marginTop: 4 }}>
                {enterErr[it.atAddress]}
              </div>
            )}
            <div>
              Entries: {typeof it.entries === 'number' ? it.entries : '—'}
            </div>
            <div title={formatQortFull(it.potQort)}>
              Pot: {formatQortList(it.potQort)} QORT
            </div>
            <div>Ends: {formatEndsLong(it.endsAt)}</div>
            <div>
              Status:{' '}
              <Chip
                size="small"
                label={formatStatus(it.status)}
                color={
                  formatStatus(it.status) === 'Active'
                    ? 'success'
                    : formatStatus(it.status) === 'Open'
                    ? 'info'
                    : formatStatus(it.status) === 'Failed'
                    ? 'error'
                    : 'default'
                }
                variant={formatStatus(it.status) === 'Ended' ? 'outlined' : 'filled'}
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
