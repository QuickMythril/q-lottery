// src/services/http/fetcher.ts
export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>;

type FetchOptions = { dedup?: boolean };

export function getBoundFetch(
  fetchImpl?: FetchLike,
  opts?: FetchOptions
): FetchLike {
  if (fetchImpl && !opts?.dedup) return fetchImpl;
  const g: any = typeof globalThis !== 'undefined' ? globalThis : undefined;
  const w: any = typeof window !== 'undefined' ? window : undefined;
  const base: FetchLike | undefined = (() => {
    if (fetchImpl) return fetchImpl;
    if (w && typeof w.fetch === 'function') return w.fetch.bind(w) as any;
    if (g && typeof (g as any).fetch === 'function') {
      const f: any = (g as any).fetch;
      if (typeof f.bind === 'function') return f.bind(g);
      return (input: any, init?: any) => f(input, init);
    }
    return undefined;
  })();
  if (!base) throw new Error('No fetch implementation available');
  if (!opts?.dedup) return base;
  const inflight = new Map<string, Promise<Response>>();
  const keyOf = (input: RequestInfo | URL, init?: RequestInit) => {
    const method = (
      init?.method ||
      (typeof input === 'object' && 'method' in (input as any)
        ? (input as any).method
        : 'GET')
    ).toUpperCase();
    if (method !== 'GET') return '';
    const url =
      typeof input === 'string'
        ? input
        : (input as URL).toString?.() || String(input);
    return `${method} ${url}`;
  };
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const key = keyOf(input, init);
    if (key) {
      const hit = inflight.get(key);
      if (hit) return hit;
      const p = base(input, init).finally(() => inflight.delete(key));
      inflight.set(key, p);
      return p;
    }
    return base(input, init);
  };
}
