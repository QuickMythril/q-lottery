/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useHistoryLotteries } from '../hooks/useHistoryLotteries';

vi.mock('../hooks/useFetchJson', () => ({
  useFetchJson: () => async (_path: string) => ({
    json: async () => ({}),
  }),
}));

vi.mock('../../../services/chain/qortalNodeAdapter', () => ({
  QortalNodeLotteryAdapter: vi.fn().mockImplementation(() => ({
    listHistoricalLotteries: vi.fn().mockResolvedValue({
      items: [
        {
          atAddress: 'AT-HIST',
          name: 'Past',
          minQort: 2,
          status: 'ended',
          endsAt: Date.now() - 1000,
        },
      ],
    }),
  })),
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

describe('useHistoryLotteries', () => {
  it('loads history and enriches items', async () => {
    const { result } = renderHook(() => useHistoryLotteries());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.items.length).toBe(1);
    });
    const item = result.current.items[0];
    expect(item.entries).toBe(5);
    expect(item.payoutQort).toBe(4);
  });
});
