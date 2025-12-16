import { useCallback, useMemo, useRef, useState } from 'react';
import { TtlCache } from '../../../services/cache/ttlCache';
import { runWithConcurrency } from '../../../services/async/semaphore';
import { getPrimaryName } from '../../../services/qortal/names';

export function useAddressNames(opts?: { ttlMs?: number; concurrency?: number }) {
  const ttlMs = opts?.ttlMs ?? 10 * 60_000;
  const concurrency = opts?.concurrency ?? 6;

  const [names, setNames] = useState<Record<string, string>>({});
  const cacheRef = useMemo(
    () => new TtlCache<string, string | undefined>(ttlMs),
    [ttlMs]
  );
  const inflightRef = useRef(new Map<string, Promise<string | undefined>>());

  const ensureName = useCallback(
    async (address?: string): Promise<string | undefined> => {
      if (!address) return undefined;

      const existing = inflightRef.current.get(address);
      if (existing) return existing;

      const p = (async () => {
        try {
          const n = await cacheRef.getOrFetch(address, () =>
            getPrimaryName(address)
          );
          if (n) {
            setNames((prev) => (prev[address] ? prev : { ...prev, [address]: n }));
          }
          return n;
        } finally {
          inflightRef.current.delete(address);
        }
      })();

      inflightRef.current.set(address, p);
      return p;
    },
    [cacheRef]
  );

  const ensureMany = useCallback(
    async (addresses: Array<string | undefined>) => {
      const uniq = Array.from(new Set(addresses.filter(Boolean) as string[]));
      if (uniq.length === 0) return;
      await runWithConcurrency(uniq, concurrency, async (addr) => {
        await ensureName(addr);
      });
    },
    [concurrency, ensureName]
  );

  return { names, ensureName, ensureMany };
}

export default useAddressNames;
