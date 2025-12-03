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

  const nameCacheRef = useMemo(
    () => new TtlCache<string, string | undefined>(10 * 60_000),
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
      const base: HistoryItem[] = items.map((it: any) => ({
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
      await runWithConcurrency(base, 2, async (it) => {
        try {
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            cutoffTimestampMs: it.endsAt ?? Number.MAX_SAFE_INTEGER,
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
    } catch (e: any) {
      setError(e?.message || String(e));
      setLoading(false);
    }
  }, [enrichForUi, ensureName]);

  useEffect(() => {
    load();
  }, [load]);

  return { items, setItems, names, loading, error, refresh: load };
}

export default useHistoryLotteries;
