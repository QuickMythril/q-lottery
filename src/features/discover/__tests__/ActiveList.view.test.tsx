/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ActiveList } from '../ActiveList';

const mockState: any = {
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
};

vi.mock('../hooks/useActiveLotteries', () => ({
  useActiveLotteries: () => mockState,
}));

vi.mock('../hooks/useFetchJson', () => ({
  useFetchJson: () => async () => ({
    json: async () => ({}),
  }),
}));

vi.mock('../../../lib/qortal', () => ({
  getUserAccount: vi.fn().mockResolvedValue({ address: 'QTEST' }),
  hasQortalRequest: () => true,
}));

describe('ActiveList', () => {
  it('renders active count and a lottery card', async () => {
    Object.assign(mockState, {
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
      loadingItem: {},
      loading: false,
    });
    render(<ActiveList />);
    expect(await screen.findByText(/Active:\s*1/i)).toBeInTheDocument();
    expect(screen.getByText('Test Lottery')).toBeInTheDocument();
    expect(screen.getByText(/Enter/i)).toBeInTheDocument();
  });

  it('shows partial-data indicator tooltip when details are still loading', async () => {
    Object.assign(mockState, {
      items: [
        {
          atAddress: 'AT_PARTIAL',
          name: 'Partial',
          minQort: 1,
          status: 'active',
          endsAt: undefined,
          entries: undefined,
          potQort: undefined,
          tags: undefined,
        },
      ],
      loadingItem: { AT_PARTIAL: true },
      loading: false,
    });
    render(<ActiveList />);
    const spinner = await screen.findByRole('progressbar');
    expect(await screen.findByText(/Data incomplete/i)).toBeInTheDocument();
    fireEvent.mouseOver(spinner);
    expect(
      await screen.findByText(/Some details are missing/i)
    ).toBeInTheDocument();
  });
});
