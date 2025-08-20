import { describe, it, expect } from 'vitest';
import {
  InMemoryLotteryAdapter,
  normalize,
  toDetails,
} from '../lotteryAdapter';

describe('ChainLotteryAdapter normalization', () => {
  const now = Date.now();
  const raw = {
    atAddress: 'AT123',
    minQort: 2.5,
    windowMinutes: 1440,
    startedAt: now - 1000,
    endsAt: now + 1000,
    tags: ['lottery', '2.5'],
  };

  it('normalize produces a LotteryListItem', () => {
    const item = normalize(raw);
    expect(item.atAddress).toBe('AT123');
    expect(item.type).toBe('LOTTERY');
    expect(
      item.status === 'active' ||
        item.status === 'ended' ||
        item.status === 'unknown'
    ).toBe(true);
  });

  it('toDetails adds description', () => {
    const det = toDetails(raw);
    expect(det.description).toBeTruthy();
  });

  it('InMemory adapter returns items and details', async () => {
    const ad = new InMemoryLotteryAdapter({ active: [raw], history: [] });
    const active = await ad.listActiveLotteries();
    expect(active.length).toBe(1);
    const d = await ad.getLotteryDetails('AT123');
    expect(d?.atAddress).toBe('AT123');
  });
});
