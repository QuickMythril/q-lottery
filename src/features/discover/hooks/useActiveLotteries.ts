import { useCallback, useEffect, useMemo, useState } from 'react';
import { QortalNodeLotteryAdapter } from '../../../services/chain/qortalNodeAdapter';
import { runWithConcurrency } from '../../../services/async/semaphore';
import { createUiEnricher } from '../createUiEnricher';
import { getQortBalance } from '../../../services/qortal/balance';
import { useFetchJson } from './useFetchJson';

export type ActiveItem = {
  atAddress: string;
  name?: string;
  description?: string;
  tags?: string[];
  minQort?: number;
  status?: string;
  startedAt?: number;
  endsAt?: number;
  creatorAddress?: string;
  entries?: number;
  potQort?: number;
  payoutQort?: number;
  winnerAddress?: string;
  userEntered?: boolean;
};

type UseActiveArgs = {
  userAddress?: string;
};

export function useActiveLotteries(args?: UseActiveArgs) {
  const { userAddress } = args || {};
  const fetchJson = useFetchJson();
  const [items, setItems] = useState<ActiveItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingItem, setLoadingItem] = useState<Record<string, boolean>>({});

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

  // Fast-path loader: fetches /at/{addr} and computes endsAt using sleepUntilHeight (no /data call)
  const fetchAtInfoAndData = useCallback(
    async (atAddress: string, currentHeight: number | undefined) => {
      let info: any = undefined;
      try {
        const infoRes: any = await fetchJson(`/at/${atAddress}`);
        info = await infoRes.json();
      } catch {}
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
    },
    [fetchJson]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const adapter = new QortalNodeLotteryAdapter();
      const list = await adapter.listActiveLotteries();
      const baseItems: ActiveItem[] = list.map((it: any) => ({
        atAddress: it.atAddress,
        name: it.name,
        minQort: it.minQort,
        status: it.status,
        startedAt: it.startedAt,
        endsAt: it.endsAt,
      }));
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

      await runWithConcurrency(baseItems, 4, async (it) => {
        try {
          setLoadingItem((prev) => ({ ...prev, [it.atAddress]: true }));
          const { endsFromData } = await fetchAtInfoAndData(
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
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            cutoffTimestampMs: Number.MAX_SAFE_INTEGER,
            userAddress,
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
  }, [enrichForUi, fetchAtInfoAndData, fetchJson, userAddress]);

  useEffect(() => {
    load();
  }, [load]);

  return { items, setItems, loading, error, loadingItem, refresh: load };
}

export default useActiveLotteries;
