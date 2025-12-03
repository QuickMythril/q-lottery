/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { HistoryList } from '../HistoryList';

const mockHistoryState: any = {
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
};

vi.mock('../hooks/useHistoryLotteries', () => ({
  useHistoryLotteries: () => mockHistoryState,
}));

describe('HistoryList', () => {
  it('renders history count and a history card', async () => {
    Object.assign(mockHistoryState, {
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
      hasMore: true,
    });
    render(<HistoryList />);
    expect(await screen.findByText(/Historical:\s*1/i)).toBeInTheDocument();
    expect(screen.getByText('Historic Lottery')).toBeInTheDocument();
    expect(screen.getByText(/Winner:/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /load more/i })).toBeInTheDocument();
  });

  it('shows partial-data indicator tooltip when fields are missing', async () => {
    Object.assign(mockHistoryState, {
      items: [
        {
          atAddress: 'AT_MISSING',
          name: 'Missing Fields',
          minQort: 2,
          status: 'ended',
          endsAt: Date.now() - 120_000,
          entries: undefined,
          payoutQort: undefined,
          winnerAddress: undefined,
          creatorAddress: undefined,
          tags: [],
        },
      ],
      hasMore: false,
    });
    render(<HistoryList />);
    const spinner = await screen.findByRole('progressbar');
    expect(await screen.findByText(/Data incomplete/i)).toBeInTheDocument();
    fireEvent.mouseOver(spinner);
    expect(
      await screen.findByText(/Some details are still loading/i)
    ).toBeInTheDocument();
  });
});
