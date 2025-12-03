import { useMemo } from 'react';
import { getBoundFetch } from '../../../services/http/fetcher';

/**
 * Shared JSON fetcher with deduped GETs.
 * Returns a function that issues a fetch for the given path and optional query params.
 */
export function useFetchJson() {
  const fetcherRef = useMemo(
    () => getBoundFetch(undefined, { dedup: true }),
    []
  );
  return useMemo(() => {
    return async (path: string, params?: Record<string, any>) => {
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

export default useFetchJson;
