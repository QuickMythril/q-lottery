// src/services/chain/qortalNodeAdapter.ts
import type { ChainLotteryAdapter, RawLottery } from './lotteryAdapter';
import { normalize, toDetails } from './lotteryAdapter';
import type { FetchLike } from '../http/fetcher';
import { getBoundFetch } from '../http/fetcher';

export type QortalNodeAdapterOptions = {
  baseUrl?: string;
  fetchImpl?: FetchLike;
  limit?: number;
  codehashes?: string[]; // optional overrides/extra historical variants
};

function join(base: string, path: string) {
  if (!base) return path;
  if (base.endsWith('/') && path.startsWith('/')) return base + path.slice(1);
  if (!base.endsWith('/') && !path.startsWith('/')) return base + '/' + path;
  return base + path;
}

type AtSummary = {
  ATAddress: string;
  creation?: number;
  isFinished?: boolean;
  isSleeping?: boolean;
  hadFatalError?: boolean;
};

type AtDetails = {
  ATAddress: string;
  creation?: number;
  isFinished?: boolean;
  isSleeping?: boolean;
  hadFatalError?: boolean;
  name?: string;
  description?: string;
  tags?: string | string[];
};

const DEFAULT_CODEHASHES = [
  // Canonical Lottery v1.0.0 (from docs/LOTTERY_CODE_HASH.md)
  'GA2GF79hfJeTy1TezS4sUZWS4vxJKs4qqwJ49h3NN8H9',
];

function parseMinQortFromText(
  tags?: string | string[],
  description?: string
): number | undefined {
  const tagCandidates: string[] = Array.isArray(tags)
    ? tags
    : typeof tags === 'string'
      ? tags.split(',')
      : [];
  for (const raw of tagCandidates) {
    const t = String(raw).trim();
    const m = t.match(/^([0-9]+(?:\.[0-9]+)?)$/);
    if (m) {
      const n = Number(m[1]);
      if (isFinite(n) && n > 0) return n;
    }
  }
  if (description) {
    const m = description.match(/Send exactly\s+([0-9]+(?:\.[0-9]+)?)\s+QORT/i);
    if (m) {
      const n = Number(m[1]);
      if (isFinite(n) && n > 0) return n;
    }
  }
  return undefined;
}

export class QortalNodeLotteryAdapter implements ChainLotteryAdapter {
  private baseUrl: string;
  private fetcher: FetchLike;
  private defaultLimit: number;
  private codehashes: string[];

  constructor(opts?: QortalNodeAdapterOptions) {
    this.baseUrl = opts?.baseUrl ?? '';
    this.fetcher = getBoundFetch(opts?.fetchImpl, { dedup: true });
    this.defaultLimit = opts?.limit ?? 500;
    this.codehashes =
      opts?.codehashes && opts.codehashes.length > 0
        ? opts.codehashes
        : DEFAULT_CODEHASHES;
  }

  private async getJson<T>(url: string): Promise<T> {
    const res = await this.fetcher(url);
    if (!res.ok)
      throw new Error(`Fetch failed: ${res.status} ${res.statusText}`);
    const ct = (res as any).headers?.get
      ? (res as any).headers.get('content-type') || ''
      : '';
    if (ct.includes('application/json'))
      return (await (res as any).json()) as T;
    const text = await (res as any).text();
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new Error('Unexpected response: not JSON');
    }
  }

  private async fetchByFunction(
    hash: string,
    limit?: number
  ): Promise<AtSummary[]> {
    const tryUrls = [
      join(this.baseUrl, `/at/byfunction/${hash}`),
      join(
        this.baseUrl,
        `/at/byfunction/${hash}?limit=${limit ?? this.defaultLimit}`
      ),
    ];
    for (const url of tryUrls) {
      try {
        const arr = await this.getJson<any[]>(url);
        if (Array.isArray(arr)) return arr as AtSummary[];
      } catch {}
    }
    return [];
  }

  private async fetchAt(addr: string): Promise<AtDetails | null> {
    const url = join(this.baseUrl, `/at/${addr}`);
    try {
      return await this.getJson<AtDetails>(url);
    } catch {
      return null;
    }
  }

  private async hydrate(
    summary: AtSummary
  ): Promise<(RawLottery & { failed?: boolean }) | null> {
    const det = await this.fetchAt(summary.ATAddress);
    const minQort = parseMinQortFromText(det?.tags, det?.description);
    const startedAt = det?.creation ?? summary.creation;
    const ended = det?.isFinished ?? summary.isFinished ?? false;
    const failed = det?.hadFatalError ?? summary.hadFatalError ?? false;
    const obj: RawLottery & { failed?: boolean } = {
      atAddress: summary.ATAddress,
      name: det?.name,
      minQort,
      windowMinutes: undefined,
      startedAt,
      endsAt: ended ? (startedAt ?? Date.now() - 1) : undefined,
      tags: Array.isArray(det?.tags)
        ? (det!.tags as string[])
        : det?.tags
          ? [det.tags as string]
          : undefined,
      description: det?.description,
      failed,
    } as any;
    return obj;
  }

  async listActiveLotteries() {
    // Query all known hashes and merge unique addresses
    const uniq = new Map<string, AtSummary>();
    for (const hash of this.codehashes) {
      const list = await this.fetchByFunction(hash, this.defaultLimit);
      for (const it of list) uniq.set(it.ATAddress, it);
    }
    if (uniq.size === 0) return [];
    // Return summaries immediately; avoid per-AT hydration here
    const items = [...uniq.values()]
      .filter((s) => !s.isFinished && !s.hadFatalError)
      .map((s) =>
        normalize({
          atAddress: s.ATAddress,
          startedAt: s.creation,
        } as any)
      );
    return items;
  }

  async listHistoricalLotteries(opts?: { limit?: number; cursor?: string }) {
    const uniq = new Map<string, AtSummary>();
    for (const hash of this.codehashes) {
      const list = await this.fetchByFunction(
        hash,
        opts?.limit ?? this.defaultLimit
      );
      for (const it of list) uniq.set(it.ATAddress, it);
    }
    if (uniq.size === 0) return { items: [], nextCursor: undefined };
    const all = [...uniq.values()];
    all.sort(
      (a, b) => (b.creation ?? Number.MIN_SAFE_INTEGER) - (a.creation ?? 0)
    );
    const offset = opts?.cursor ? Number(opts.cursor) || 0 : 0;
    const limit = opts?.limit ?? this.defaultLimit;
    const slice = all.slice(offset, offset + limit);
    const raws = await Promise.all(slice.map((s) => this.hydrate(s)));
    const items = (raws.filter(Boolean) as any[]).map((r: any) => ({
      ...normalize(r),
      failed: r.failed,
    }));
    const nextCursor =
      offset + limit < all.length ? String(offset + limit) : undefined;
    return {
      items: items.filter((it: any) => it.status === 'ended' || it.failed),
      nextCursor,
    };
  }

  async getLotteryDetails(atAddress: string) {
    const d = await this.fetchAt(atAddress);
    if (!d) return null;
    const raw: RawLottery = { atAddress, startedAt: d.creation } as any;
    const det = toDetails(raw);
    (det as any).failed = d.hadFatalError === true;
    return det;
  }
}
