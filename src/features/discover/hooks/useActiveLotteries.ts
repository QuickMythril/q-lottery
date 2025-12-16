import { useCallback, useEffect, useMemo, useState } from 'react';
import { QortalNodeLotteryAdapter } from '../../../services/chain/qortalNodeAdapter';
import { runWithConcurrency } from '../../../services/async/semaphore';
import { createUiEnricher } from '../createUiEnricher';
import { getQortBalance } from '../../../services/qortal/balance';
import { useFetchJson } from './useFetchJson';
import { useAddressNames } from './useAddressNames';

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
  const { names, ensureName, ensureMany } = useAddressNames();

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

      await runWithConcurrency(baseItems, 4, async (it) => {
        try {
          setLoadingItem((prev) => ({ ...prev, [it.atAddress]: true }));
          const derived = await enrichForUi({
            atAddress: it.atAddress,
            cutoffTimestampMs: Number.MAX_SAFE_INTEGER,
            userAddress,
            allowFetchData: true,
          });
          void ensureName((derived as any).creatorAddress);
          void ensureName((derived as any).winnerAddress);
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
                    endsAt: (derived as any).endsAt ?? p.endsAt,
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
  }, [enrichForUi, userAddress]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    items,
    setItems,
    names,
    ensureName,
    ensureMany,
    loading,
    error,
    loadingItem,
    refresh: load,
  };
}

export default useActiveLotteries;
