// src/services/chain/__tests__/qortalNodeAdapter.test.ts
import { describe, it, expect } from 'vitest';
import { QortalNodeLotteryAdapter } from '../qortalNodeAdapter';
import type { FetchLike } from '../../http/fetcher';

const fetchMock: FetchLike = async (input: RequestInfo | URL) => {
  const url = String(input);
  if (url.includes('/at/byfunction/')) {
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => [
        {
          ATAddress: 'AT_ACTIVE',
          isSleeping: true,
          isFinished: false,
          hadFatalError: false,
          creation: 1000,
        },
        {
          ATAddress: 'AT_PAYING',
          isSleeping: false,
          isFinished: false,
          hadFatalError: false,
          creation: 1000,
        },
        {
          ATAddress: 'AT_ENDED',
          isSleeping: false,
          isFinished: true,
          hadFatalError: false,
          creation: 1000,
        },
        {
          ATAddress: 'AT_FAIL',
          isSleeping: false,
          isFinished: false,
          hadFatalError: true,
          creation: 1000,
        },
      ],
    } as any;
  }
  if (url.endsWith('/at/AT_ACTIVE')) {
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        ATAddress: 'AT_ACTIVE',
        isSleeping: true,
        isFinished: false,
        hadFatalError: false,
        creation: 1000,
        name: 'A',
        description: 'Send exactly 5.2 QORT',
        tags: 'lottery,5.2',
      }),
    } as any;
  }
  if (url.endsWith('/at/AT_PAYING')) {
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        ATAddress: 'AT_PAYING',
        isSleeping: false,
        isFinished: false,
        hadFatalError: false,
        creation: 1000,
        name: 'B',
        description: 'Send exactly 5.2 QORT',
        tags: 'lottery,5.2',
      }),
    } as any;
  }
  if (url.endsWith('/at/AT_ENDED')) {
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        ATAddress: 'AT_ENDED',
        isSleeping: false,
        isFinished: true,
        hadFatalError: false,
        creation: 1000,
        name: 'C',
        description: 'Send exactly 5.2 QORT',
        tags: 'lottery,5.2',
      }),
    } as any;
  }
  if (url.endsWith('/at/AT_FAIL')) {
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        ATAddress: 'AT_FAIL',
        isSleeping: false,
        isFinished: false,
        hadFatalError: true,
        creation: 1000,
        name: 'D',
        description: 'Send exactly 5.2 QORT',
        tags: 'lottery,5.2',
      }),
    } as any;
  }
  return {
    ok: false,
    status: 404,
    statusText: 'Not Found',
    text: async () => '',
  } as any;
};

describe('QortalNodeLotteryAdapter', () => {
  it('fetches via byfunction, hydrates details, splits active/history', async () => {
    const ad = new QortalNodeLotteryAdapter({
      baseUrl: 'http://node',
      fetchImpl: fetchMock,
      limit: 50,
    });
    const active = await ad.listActiveLotteries();
    expect(active.length).toBe(2); // active + paying; failed filtered out
    expect(active.map((a) => a.atAddress).sort()).toEqual(
      ['AT_ACTIVE', 'AT_PAYING'].sort()
    );

    const { items: history } = await ad.listHistoricalLotteries({ limit: 50 });
    expect(history.length).toBe(2); // ended + failed
    expect(history.map((h) => h.atAddress).sort()).toEqual(
      ['AT_ENDED', 'AT_FAIL'].sort()
    );
  });
});
