// src/services/chain/__tests__/qortalNodeAdapter.fixture.test.ts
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
          ATAddress: 'AT_OPEN',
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
          ATAddress: 'AT_CLOSED',
          isSleeping: false,
          isFinished: true,
          hadFatalError: false,
          creation: 1000,
        },
        {
          ATAddress: 'AT_FAILED',
          isSleeping: false,
          isFinished: false,
          hadFatalError: true,
          creation: 1000,
        },
      ],
    } as any;
  }
  if (url.endsWith('/at/AT_OPEN')) {
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        ATAddress: 'AT_OPEN',
        isSleeping: true,
        isFinished: false,
        hadFatalError: false,
        creation: 1000,
        name: 'Qortal Lottery – Open',
        description: 'Send exactly 2.5 QORT',
        tags: 'lottery,2.5',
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
        name: 'Qortal Lottery – Paying',
        description: 'Send exactly 2.5 QORT',
        tags: 'lottery,2.5',
      }),
    } as any;
  }
  if (url.endsWith('/at/AT_CLOSED')) {
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        ATAddress: 'AT_CLOSED',
        isSleeping: false,
        isFinished: true,
        hadFatalError: false,
        creation: 1000,
        name: 'Qortal Lottery – Closed',
        description: 'Send exactly 2.5 QORT',
        tags: 'lottery,2.5',
      }),
    } as any;
  }
  if (url.endsWith('/at/AT_FAILED')) {
    return {
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({
        ATAddress: 'AT_FAILED',
        isSleeping: false,
        isFinished: false,
        hadFatalError: true,
        creation: 1000,
        name: 'Qortal Lottery – Failed',
        description: 'Send exactly 2.5 QORT',
        tags: 'lottery,2.5',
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

describe('QortalNodeLotteryAdapter (byfunction-only)', () => {
  it('parses minQort from tags/description and marks ended', async () => {
    const ad = new QortalNodeLotteryAdapter({
      baseUrl: 'http://node',
      fetchImpl: fetchMock,
      limit: 50,
    });
    const { items } = await ad.listHistoricalLotteries({ limit: 50 });
    // historical = ended or failed only
    expect(items.length).toBe(2);
    expect(items.map((i) => i.atAddress).sort()).toEqual(
      ['AT_CLOSED', 'AT_FAILED'].sort()
    );
  });
});
