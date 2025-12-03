import type { ChainLotteryAdapter } from './lotteryAdapter';
import { normalize, toDetails } from './lotteryAdapter';
import type { FetchLike } from '../http/fetcher';
import { getBoundFetch } from '../http/fetcher';

export type DirectNodeAdapterOptions = {
  baseUrl?: string;
  endpoints?: {
    active?: string;
    history?: string;
    details?: (addr: string) => string;
  };
  fetchImpl?: FetchLike;
  queryParams?: Record<string, string | number | undefined>;
};

const DEFAULT_ENDPOINTS = {
  active: '/at/lottery/active',
  history: '/at/lottery/history',
  details: (addr: string) => `/at/lottery/${addr}`,
};

function join(base: string, path: string) {
  if (!base) return path;
  if (base.endsWith('/') && path.startsWith('/')) return base + path.slice(1);
  if (!base.endsWith('/') && !path.startsWith('/')) return base + '/' + path;
  return base + path;
}

async function getJson<T>(fetcher: FetchLike, url: string): Promise<T> {
  const res = await fetcher(url);
  if (!res.ok) throw new Error(`Fetch failed: ${res.status} ${res.statusText}`);
  const ct = (res as any).headers?.get
    ? (res as any).headers.get('content-type') || ''
    : '';
  if (ct.includes('application/json')) return (await (res as any).json()) as T;
  const text = await (res as any).text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error('Unexpected response: not JSON');
  }
}

export class DirectNodeLotteryAdapter implements ChainLotteryAdapter {
  private baseUrl: string;
  private endpoints: {
    active: string;
    history: string;
    details: (addr: string) => string;
  };
  private fetcher: FetchLike;
  private q: Record<string, string | number | undefined>;

  constructor(opts?: DirectNodeAdapterOptions) {
    this.baseUrl = opts?.baseUrl ?? '';
    this.fetcher = getBoundFetch(opts?.fetchImpl, { dedup: true });
    this.q = opts?.queryParams ?? {};
    this.endpoints = {
      active: opts?.endpoints?.active ?? DEFAULT_ENDPOINTS.active,
      history: opts?.endpoints?.history ?? DEFAULT_ENDPOINTS.history,
      details: opts?.endpoints?.details ?? DEFAULT_ENDPOINTS.details,
    };
  }

  private withQuery(u: string) {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(this.q)) {
      if (v !== undefined) params.set(k, String(v));
    }
    const qs = params.toString();
    if (!qs) return u;
    return u + (u.includes('?') ? '&' : '?') + qs;
  }

  async listActiveLotteries() {
    const url = this.withQuery(join(this.baseUrl, this.endpoints.active));
    const arr = await getJson<any[]>(this.fetcher, url);
    return (arr ?? []).map(normalize);
  }

  async listHistoricalLotteries(opts?: { limit?: number; cursor?: string }) {
    let url = this.withQuery(join(this.baseUrl, this.endpoints.history));
    const qp = new URLSearchParams();
    if (opts?.limit) qp.set('limit', String(opts.limit));
    if (opts?.cursor) qp.set('cursor', String(opts.cursor));
    const s = qp.toString();
    if (s) url += (url.includes('?') ? '&' : '?') + s;
    const arr = await getJson<any[]>(this.fetcher, url);
    const items = (arr ?? []).map(normalize);
    const cursorVal =
      typeof opts?.cursor === 'string' ? Number(opts.cursor) || 0 : 0;
    const nextCursor =
      opts?.limit && items.length === opts.limit
        ? String(cursorVal + opts.limit)
        : undefined;
    return { items, nextCursor };
  }

  async getLotteryDetails(atAddress: string) {
    const url = join(this.baseUrl, this.endpoints.details(atAddress));
    const obj = await getJson<any>(this.fetcher, url);
    return obj ? toDetails(obj) : null;
  }
}
