import { useCallback, useEffect, useMemo, useState } from 'react';
import { QortalNodeLotteryAdapter } from '../../../services/chain/qortalNodeAdapter';
import { createUiEnricher } from '../createUiEnricher';
import { getQortBalance } from '../../../services/qortal/balance';
import { useFetchJson } from './useFetchJson';
import { TtlCache } from '../../../services/cache/ttlCache';
import { runWithConcurrency } from '../../../services/async/semaphore';
import { getPrimaryName } from '../../../services/qortal/names';

export type HistoryItem = {
  atAddress: string;
  name?: string;
  description?: string;
  tags?: string[];
  minQort?: number;
  status?: string;
  failed?: boolean;
  startedAt?: number;
  endsAt?: number;
  creatorAddress?: string;
  entries?: number;
  potQort?: number;
  payoutQort?: number;
  winnerAddress?: string;
};

export function useHistoryLotteries() {
  const fetchJson = useFetchJson();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | undefined>(undefined);

  const nameCacheRef = useMemo(
    () => new TtlCache<string, string | undefined>(10 * 60_000),
    []
  );
  const enrichForUi = useMemo(
    () =>
      createUiEnricher({
        fetchJson: async (path, params) => {
          const res: any = await fetchJson(path, params);
          const ct =
            typeof res?.headers?.get === 'function'
              ? String(res.headers.get('content-type') || '')
              : '';
          const looksBinary =
            ct.includes('application/octet-stream') ||
            ct.includes('application/binary') ||
            path.endsWith('/data');
          if (looksBinary && typeof res?.arrayBuffer === 'function') {
            const buf = await res.arrayBuffer();
            const bytes = new Uint8Array(buf);
            const hex = Array.from(bytes)
              .map((b) => b.toString(16).padStart(2, '0'))
              .join('');
            return { dataBytesHex: hex };
          }
          try {
            return await res.json();
          } catch {
            const text = await res.text();
            return JSON.parse(text);
          }
        },
        getBalance: getQortBalance,
      }),
    [fetchJson]
  );

  const mergeItems = useCallback(
    (incoming: HistoryItem[]) => {
      setItems((prev) => {
        const map = new Map<string, HistoryItem>();
        for (const p of prev) map.set(p.atAddress, p);
        for (const it of incoming) {
          const existing = map.get(it.atAddress) || {};
          map.set(it.atAddress, { ...existing, ...it });
        }
        return [...map.values()].sort(
          (a, b) => (b.endsAt ?? 0) - (a.endsAt ?? 0)
        );
      });
    },
    [setItems]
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

  const hydrateBatch = useCallback(
    async (batch: HistoryItem[]) => {
      await runWithConcurrency(batch, 3, async (it) => {
        try {
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            cutoffTimestampMs: it.endsAt ?? Number.MAX_SAFE_INTEGER,
            allowFetchData: true,
          });
          ensureName(derived.creatorAddress);
          ensureName(derived.winnerAddress);
          setItems((prev) =>
            prev.map((p) =>
              p.atAddress === it.atAddress ? { ...p, ...derived } : p
            )
          );
        } catch {}
      });
    },
    [enrichForUi, ensureName]
  );

  const loadPage = useCallback(
    async (cursor?: string, append = false) => {
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setItems([]);
        setNextCursor(undefined);
      }
      setError(null);
      try {
        const adapter = new QortalNodeLotteryAdapter();
        const { items: rawItems, nextCursor } =
          await adapter.listHistoricalLotteries({
            limit: 50,
            cursor,
          });
        const base: HistoryItem[] = rawItems
          .map((it: any) => ({
            atAddress: it.atAddress,
            name: it.name,
            minQort: it.minQort,
            status: it.status,
            failed: (it as any).failed === true,
            startedAt: it.startedAt,
            endsAt: it.endsAt,
          }))
          .filter((it) => !!it.atAddress);
        mergeItems(base);
        setNextCursor(nextCursor);
        append ? setLoadingMore(false) : setLoading(false);
        await hydrateBatch(base);
      } catch (e: any) {
        setError(e?.message || String(e));
        append ? setLoadingMore(false) : setLoading(false);
      }
    },
    [mergeItems, hydrateBatch]
  );

  useEffect(() => {
    loadPage();
  }, [loadPage]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    await loadPage(nextCursor, true);
  }, [nextCursor, loadPage, loadingMore]);

  return {
    items,
    setItems,
    names,
    loading,
    loadingMore,
    hasMore: !!nextCursor,
    error,
    refresh: () => loadPage(),
    loadMore,
  };
}

export default useHistoryLotteries;
