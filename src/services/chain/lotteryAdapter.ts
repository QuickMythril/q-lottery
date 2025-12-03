import type { LotteryListItem, LotteryDetails } from '../../models/lottery';
import { isActive } from '../../utils/time';
import {
  generateDefaultName,
  generateDescription,
} from '../../lib/lottery/meta';

export interface ChainLotteryAdapter {
  listActiveLotteries(): Promise<LotteryListItem[]>;
  listHistoricalLotteries(opts?: {
    limit?: number;
    cursor?: string;
  }): Promise<{ items: LotteryListItem[]; nextCursor?: string }>;
  getLotteryDetails(atAddress: string): Promise<LotteryDetails | null>;
}

// Raw shape is deliberately generic; backends can map to this minimal contract
export type RawLottery = {
  atAddress: string;
  name?: string;
  minQort?: number;
  windowMinutes?: number;
  startedAt?: number; // ms
  endsAt?: number; // ms
  tags?: string[];
  description?: string;
};

export function normalize(raw: RawLottery): LotteryListItem {
  const name = raw.name ?? generateDefaultName(raw.windowMinutes ?? 0);
  const minQort = raw.minQort ?? 0;
  const windowMinutes = raw.windowMinutes ?? 0;
  const status = isActive(Date.now(), raw.startedAt, raw.endsAt);
  return {
    atAddress: raw.atAddress,
    name,
    type: 'LOTTERY',
    minQort,
    windowMinutes,
    startedAt: raw.startedAt,
    endsAt: raw.endsAt,
    status,
    tags: raw.tags,
  };
}

export function toDetails(raw: RawLottery): LotteryDetails {
  const base = normalize(raw);
  const description = raw.description ?? generateDescription(base.minQort);
  return { ...base, description };
}

// In-memory adapter useful for tests and local dev
export class InMemoryLotteryAdapter implements ChainLotteryAdapter {
  private active: RawLottery[];
  private history: RawLottery[];
  constructor(params?: { active?: RawLottery[]; history?: RawLottery[] }) {
    this.active = params?.active ?? [];
    this.history = params?.history ?? [];
  }
  async listActiveLotteries(): Promise<LotteryListItem[]> {
    return this.active.map(normalize);
  }
  async listHistoricalLotteries(opts?: {
    limit?: number;
    cursor?: string;
  }): Promise<{ items: LotteryListItem[]; nextCursor?: string }> {
    const limit = opts?.limit ?? this.history.length;
    const offset = opts?.cursor ? Number(opts.cursor) || 0 : 0;
    const items = this.history.slice(offset, offset + limit).map(normalize);
    const nextCursor =
      offset + limit < this.history.length ? String(offset + limit) : undefined;
    return { items, nextCursor };
  }
  async getLotteryDetails(atAddress: string): Promise<LotteryDetails | null> {
    const raw = [...this.active, ...this.history].find(
      (x) => x.atAddress === atAddress
    );
    return raw ? toDetails(raw) : null;
  }
}
