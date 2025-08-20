// src/services/http/fetcher.ts
export type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>;

export function getBoundFetch(fetchImpl?: FetchLike): FetchLike {
  if (fetchImpl) return fetchImpl;
  const g: any = typeof globalThis !== 'undefined' ? globalThis : undefined;
  const w: any = typeof window !== 'undefined' ? window : undefined;
  if (w && typeof w.fetch === 'function') return w.fetch.bind(w);
  if (g && typeof (g as any).fetch === 'function') {
    const f: any = (g as any).fetch;
    if (typeof f.bind === 'function') return f.bind(g);
    return (input: any, init?: any) => f(input, init);
  }
  throw new Error('No fetch implementation available');
}
