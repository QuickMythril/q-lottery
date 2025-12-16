/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useActiveLotteries } from '../hooks/useActiveLotteries';

vi.mock('../hooks/useFetchJson', () => {
  const fetchJson = async (_path: string) => ({
    json: async () => ({}),
  });
  return { useFetchJson: () => fetchJson };
});

vi.mock('../../../services/chain/qortalNodeAdapter', () => ({
  QortalNodeLotteryAdapter: vi.fn().mockImplementation(() => ({
    listActiveLotteries: vi.fn().mockResolvedValue([
      {
        atAddress: 'AT1',
        name: 'A1',
        minQort: 1,
        status: 'active',
        startedAt: Date.now() - 1000,
        endsAt: Date.now() + 1000,
      },
    ]),
  })),
}));

vi.mock('../createUiEnricher', () => ({
  createUiEnricher: () => async () => ({
    entries: 2,
    potQort: 3,
    endsAt: Date.now() + 2000,
  }),
}));

describe('useActiveLotteries', () => {
  it('loads active lotteries and enriches them', async () => {
    const { result } = renderHook(() => useActiveLotteries());
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.items.length).toBe(1);
    });
    const item = result.current.items[0];
    expect(item.entries).toBe(2);
    expect(item.potQort).toBe(3);
  });
});
