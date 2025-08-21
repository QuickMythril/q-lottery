// src/features/discover/ActiveList.tsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QortalNodeLotteryAdapter } from '../../services/chain/qortalNodeAdapter';
import { getBoundFetch } from '../../services/http/fetcher';
import { formatMinEntryQort, formatEndsLong, formatStatus } from './presenters';
import { formatQortList, formatQortFull } from '../../lib/format/amount';
import { createCoreSearch } from '../../services/chain/coreSearch';
import { createUiEnricher } from './createUiEnricher';
import { getQortBalance } from '../../services/qortal/balance';
import { canEnterLottery } from '../../services/lottery/enter';
import { getUserAccount } from '../../lib/qortal';
import { runWithConcurrency } from '../../services/async/semaphore';
import { enterLottery } from '../../services/lottery/enter';
import { toast } from '../../components/toastBus';
import {
  Alert,
  Button,
  Chip,
  Skeleton,
  Tooltip,
  CircularProgress,
} from '@mui/material';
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
  // derived (optional; may be absent in fast path)
  creatorAddress?: string;
  entries?: number;
  potQort?: number;
  payoutQort?: number;
  winnerAddress?: string;
  userEntered?: boolean;
};

function useFetchJson() {
  const fetcherRef = useMemo(
    () => getBoundFetch(undefined, { dedup: true }),
    []
  );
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

// Fast-path loader: fetches /at/{addr} and computes endsAt using sleepUntilHeight (no /data call)
async function fetchAtInfoAndData(
  fetchJson: any,
  atAddress: string,
  currentHeight: number | undefined
) {
  // 1) /at/{addr}
  let info: any = undefined;
  try {
    const infoRes: any = await fetchJson(`/at/${atAddress}`);
    info = await infoRes.json();
  } catch {}
  // Compute ends using sleepUntilHeight when available
  let endsFromData: number | undefined = undefined;
  const sleepH = info?.sleepUntilHeight ?? info?.sleepUntilBlockHeight;
  if (
    typeof sleepH === 'number' &&
    Number.isFinite(sleepH) &&
    typeof currentHeight === 'number' &&
    Number.isFinite(currentHeight) &&
    sleepH > currentHeight
  ) {
    const avgBlockMs = 60_000; // approx 60s per block
    endsFromData = Date.now() + (sleepH - currentHeight) * avgBlockMs;
  }
  return { endsFromData };
}

export function ActiveList() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [userAddr, setUserAddr] = useState<string | undefined>(undefined);
  const [enterBusy, setEnterBusy] = useState<Record<string, boolean>>({});
  const [enterErr, setEnterErr] = useState<Record<string, string | undefined>>(
    {}
  );
  const [loadingItem, setLoadingItem] = useState<Record<string, boolean>>({});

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

  // Resolve the current user once (optional)
  useEffect(() => {
    (async () => {
      try {
        const user = await getUserAccount();
        if (user?.address) setUserAddr(user.address);
      } catch {}
    })();
  }, []);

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
      // Prioritize items that end soonest first
      baseItems.sort(
        (a, b) =>
          (a.endsAt || a.startedAt || 0) - (b.endsAt || b.startedAt || 0)
      );
      setItems(baseItems);
      setLoading(false);

      // Fetch current height once to support sleepUntilHeight → ETA without extra per-AT calls
      let currentHeight: number | undefined;
      try {
        const res = await fetchJson('/blocks/height');
        const num = await (res as any).json().catch(async () => {
          const t = await (res as any).text();
          const n = Number((t || '').trim());
          return Number.isFinite(n) ? n : undefined;
        });
        currentHeight =
          typeof num === 'number'
            ? num
            : (num?.height ?? num?.block ?? undefined);
      } catch {}

      // Fast-path per AT: /at/{addr} only → compute endsAt from sleepUntilHeight
      await runWithConcurrency(baseItems, 4, async (it) => {
        try {
          setLoadingItem((prev) => ({ ...prev, [it.atAddress]: true }));
          const { endsFromData } = await fetchAtInfoAndData(
            fetchJson,
            it.atAddress,
            currentHeight
          );
          setItems((prev) =>
            prev.map((p) =>
              p.atAddress === it.atAddress
                ? {
                    ...p,
                    endsAt:
                      typeof endsFromData === 'number' &&
                      Number.isFinite(endsFromData)
                        ? endsFromData
                        : p.endsAt,
                  }
                : p
            )
          );
          // Enrich to populate entries, pot, winner, and metadata
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            cutoffTimestampMs: Number.MAX_SAFE_INTEGER,
            userAddress: userAddr,
          });
          setItems((prev) =>
            prev.map((p) =>
              p.atAddress === it.atAddress
                ? {
                    ...p,
                    ...derived,
                    minQort:
                      typeof (derived as any).minQort === 'number' &&
                      Number.isFinite((derived as any).minQort) &&
                      (derived as any).minQort > 0
                        ? (derived as any).minQort
                        : p.minQort,
                    endsAt:
                      typeof endsFromData === 'number' &&
                      Number.isFinite(endsFromData)
                        ? endsFromData
                        : ((derived as any).endsAt ?? p.endsAt),
                  }
                : p
            )
          );
        } catch {
        } finally {
          setLoadingItem((prev) => ({ ...prev, [it.atAddress]: false }));
        }
      });
    } catch (e: any) {
      setError(e?.message || String(e));
      setLoading(false);
    }
  }, [fetchJson, enrichForUi, userAddr]);

  const didInitRef = useRef(false);
  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    load();
  }, [load]);

  const onEnter = useCallback(
    async (it: Item) => {
      if (!it?.atAddress) return;
      const amt = typeof it.minQort === 'number' ? it.minQort : undefined;
      if (!amt || amt <= 0) {
        setEnterErr((prev) => ({
          ...prev,
          [it.atAddress]: 'Unknown entry amount',
        }));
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
          setEnterErr((prev) => ({
            ...prev,
            [it.atAddress]: 'Please authenticate in Qortal Hub',
          }));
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
          setEnterErr((prev) => ({
            ...prev,
            [it.atAddress]: check.reason || 'Cannot enter',
          }));
          return;
        }
      } catch (e: any) {
        // Non-fatal: allow user to attempt entry, but inform
        setEnterErr((prev) => ({
          ...prev,
          [it.atAddress]: e?.message || String(e),
        }));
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
        toast("Entry sent. You're in.", 'success');
      } catch (e: any) {
        const msg = e?.message || String(e);
        setEnterErr((prev) => ({ ...prev, [it.atAddress]: msg }));
        toast(msg, 'error');
      } finally {
        setEnterBusy((prev) => ({ ...prev, [it.atAddress]: false }));
      }
    },
    [fetchJson, userAddr]
  );

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Button
          variant="outlined"
          size="small"
          onClick={load}
          disabled={loading}
        >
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
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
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
        const busy = !!enterBusy[it.atAddress];
        const now = Date.now();
        const windowClosed =
          it.status === 'ended' ||
          (typeof it.endsAt === 'number' && it.endsAt < now);
        const unauth = !userAddr;
        const minUnknown = !(typeof it.minQort === 'number' && it.minQort > 0);
        const canEnter =
          !busy && !it.userEntered && !windowClosed && !minUnknown && !unauth;
        const missing: string[] = [];
        if (typeof it.entries !== 'number') missing.push('entries');
        if (typeof it.potQort !== 'number') missing.push('pot');
        if (!it.tags || it.tags.length === 0) missing.push('tags');
        const isLoading =
          !!loadingItem[it.atAddress] || typeof it.endsAt !== 'number';
        const tooltipReason = it.userEntered
          ? 'Already entered'
          : windowClosed
            ? 'Window closed'
            : minUnknown
              ? 'Unknown entry amount'
              : unauth
                ? 'Please authenticate in Qortal Hub'
                : busy
                  ? 'Sending…'
                  : 'Send exact amount to enter';
        return (
          <LotteryCard key={it.atAddress}>
            <LotteryCardHeader
              title={
                <>
                  <div style={{ fontWeight: 600 }}>
                    {it.name || it.atAddress}
                  </div>
                  {isLoading && (
                    <Tooltip
                      title={`Some details are still loading${missing.length ? ': ' + missing.join(', ') : ''}`}
                    >
                      <CircularProgress
                        size={14}
                        thickness={6}
                        sx={{ color: '#64748b' }}
                      />
                    </Tooltip>
                  )}
                </>
              }
              actions={
                <>
                  {it.userEntered && (
                    <Chip size="small" color="success" label={"You're in"} />
                  )}
                  <Tooltip title={tooltipReason} disableInteractive>
                    <span>
                      <Button
                        onClick={() => onEnter(it)}
                        disabled={!canEnter}
                        variant="contained"
                        color="success"
                        size="small"
                      >
                        {busy ? 'Sending…' : 'Enter'}
                      </Button>
                    </span>
                  </Tooltip>
                </>
              }
            />
            {it.description && (
              <div style={{ color: '#475569', fontSize: 13, marginTop: 4 }}>
                {it.description}
              </div>
            )}
            <div>
              Address{' '}
              <Tooltip title={it.atAddress}>
                <span>{it.atAddress}</span>
              </Tooltip>
            </div>
            <div>
              Minimum Entry{' '}
              {typeof it.minQort === 'number' && it.minQort > 0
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
              Entries {typeof it.entries === 'number' ? it.entries : '—'}
            </div>
            <div title={formatQortFull(it.potQort)}>
              Pot {formatQortList(it.potQort)} QORT
            </div>
            <div>Ends {formatEndsLong(it.endsAt)}</div>
            <div>
              Status{' '}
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
                variant={
                  formatStatus(it.status) === 'Ended' ? 'outlined' : 'filled'
                }
              />
            </div>
            {it.tags && it.tags.length > 0 && (
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                Tags {it.tags.join(', ')}
              </div>
            )}
          </LotteryCard>
        );
      })}
    </div>
  );
}
