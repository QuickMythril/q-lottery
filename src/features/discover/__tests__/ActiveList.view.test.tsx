/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ActiveList } from '../ActiveList';

vi.mock('../hooks/useActiveLotteries', () => ({
  useActiveLotteries: () => ({
    items: [
      {
        atAddress: 'AT_TEST',
        name: 'Test Lottery',
        minQort: 1,
        status: 'active',
        endsAt: Date.now() + 60_000,
        entries: 2,
        potQort: 3,
        tags: ['lottery', '1'],
      },
    ],
    setItems: () => {},
    loading: false,
    error: null,
    loadingItem: {},
    refresh: vi.fn(),
  }),
}));

vi.mock('../hooks/useFetchJson', () => ({
  useFetchJson: () => async () => ({
    json: async () => ({}),
  }),
}));

vi.mock('../../../lib/qortal', () => ({
  getUserAccount: vi.fn().mockResolvedValue({ address: 'QTEST' }),
}));

describe('ActiveList', () => {
  it('renders active count and a lottery card', async () => {
    render(<ActiveList />);
    expect(await screen.findByText(/Active:\s*1/i)).toBeInTheDocument();
    expect(screen.getByText('Test Lottery')).toBeInTheDocument();
    expect(screen.getByText(/Enter/i)).toBeInTheDocument();
  });
});
