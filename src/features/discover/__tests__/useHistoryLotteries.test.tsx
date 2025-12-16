/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useHistoryLotteries } from '../hooks/useHistoryLotteries';

vi.mock('../hooks/useFetchJson', () => {
  const fetchJson = async (_path: string) => ({
    json: async () => ({}),
  });
  return { useFetchJson: () => fetchJson };
});

const historyPages = [
  [
    {
      atAddress: 'AT-HIST-1',
      name: 'Past 1',
      minQort: 2,
      status: 'ended',
      endsAt: Date.now() - 1000,
    },
  ],
  [
    {
      atAddress: 'AT-HIST-2',
      name: 'Past 2',
      minQort: 3,
      status: 'ended',
      endsAt: Date.now() - 2000,
    },
  ],
];

const runWithConcurrencyMock = vi.fn(
  async (items: any[], limit: number, worker: any) => {
    for (const item of items) await worker(item);
    return { limit };
  }
);

vi.mock('../../../services/chain/qortalNodeAdapter', () => ({
  QortalNodeLotteryAdapter: vi.fn().mockImplementation(() => {
    return {
      listHistoricalLotteries: vi.fn().mockImplementation((opts?: any) => {
        const call = opts?.cursor ? Number(opts.cursor) || 0 : 0;
        const items = historyPages[call] || [];
        const nextCursor =
          call < historyPages.length - 1 ? String(call + 1) : undefined;
        return Promise.resolve({ items, nextCursor });
      }),
    };
  }),
}));

vi.mock('../createUiEnricher', () => ({
  createUiEnricher: () => async () => ({
    entries: 5,
    payoutQort: 4,
    creatorAddress: 'QCREATOR',
    winnerAddress: 'QWINNER',
  }),
}));

vi.mock('../../../services/qortal/names', () => ({
  getPrimaryName: vi.fn().mockResolvedValue('Name'),
}));

vi.mock('../../../services/async/semaphore', () => ({
  runWithConcurrency: (items: any[], limit: number, worker: any) =>
    runWithConcurrencyMock(items, limit, worker),
}));

describe('useHistoryLotteries', () => {
  it('loads history and enriches items', async () => {
    const { result } = renderHook(() => useHistoryLotteries());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.items.length).toBe(1);
    });
    let item = result.current.items[0];
    expect(item.entries).toBe(5);
    expect(item.payoutQort).toBe(4);
    expect(result.current.hasMore).toBe(true);

    await act(async () => {
      await result.current.loadMore();
    });
    await waitFor(() => {
      expect(result.current.items.length).toBe(2);
    });
    item = result.current.items.find((i) => i.atAddress === 'AT-HIST-2')!;
    expect(item.entries).toBe(5);
    expect(result.current.hasMore).toBe(false);
    expect(runWithConcurrencyMock).toHaveBeenCalled();
    expect(runWithConcurrencyMock.mock.calls[0][1]).toBe(3);
  });
});
