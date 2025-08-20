import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DirectNodeLotteryAdapter } from '../directNodeAdapter';

function jsonResponse(obj: any) {
  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: { get: () => 'application/json' },
    json: async () => obj,
  } as any;
}

describe('DirectNodeLotteryAdapter', () => {
  let fetchMock: any;
  beforeEach(() => {
    fetchMock = vi.fn();
  });

  it('lists active lotteries and normalizes them', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([{ atAddress: 'AT1', minQort: 2.5, windowMinutes: 60 }])
    );
    const ad = new DirectNodeLotteryAdapter({
      baseUrl: 'http://node',
      endpoints: {
        active: '/at/lottery/active',
        history: '/unused',
        details: (a) => `/unused/${a}`,
      },
      fetchImpl: fetchMock,
    });
    const items = await ad.listActiveLotteries();
    expect(items.length).toBe(1);
    expect(items[0].atAddress).toBe('AT1');
    expect(items[0].type).toBe('LOTTERY');
  });

  it('gets details', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        atAddress: 'AT1',
        minQort: 2.5,
        windowMinutes: 60,
        description: 'ok',
      })
    );
    const ad = new DirectNodeLotteryAdapter({
      baseUrl: 'http://node',
      endpoints: {
        active: '/unused',
        history: '/unused',
        details: (a) => `/at/lottery/${a}`,
      },
      fetchImpl: fetchMock,
    });
    const det = await ad.getLotteryDetails('AT1');
    expect(det?.atAddress).toBe('AT1');
    expect(det?.description).toBe('ok');
  });
});
