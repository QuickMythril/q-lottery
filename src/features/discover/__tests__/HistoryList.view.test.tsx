/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { HistoryList } from '../HistoryList';

vi.mock('../hooks/useHistoryLotteries', () => ({
  useHistoryLotteries: () => ({
    items: [
      {
        atAddress: 'AT_HISTORY',
        name: 'Historic Lottery',
        minQort: 2,
        status: 'ended',
        endsAt: Date.now() - 60_000,
        entries: 10,
        payoutQort: 5,
        winnerAddress: 'QWINNER',
        creatorAddress: 'QCREATOR',
        tags: ['lottery', '2'],
      },
    ],
    names: {
      QCREATOR: 'CreatorName',
      QWINNER: 'WinnerName',
    },
    loading: false,
    loadingMore: false,
    hasMore: true,
    error: null,
    refresh: vi.fn(),
    loadMore: vi.fn(),
  }),
}));

describe('HistoryList', () => {
  it('renders history count and a history card', async () => {
    render(<HistoryList />);
    expect(await screen.findByText(/Historical:\s*1/i)).toBeInTheDocument();
    expect(screen.getByText('Historic Lottery')).toBeInTheDocument();
    expect(screen.getByText(/Winner:/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /load more/i })).toBeInTheDocument();
  });
});
