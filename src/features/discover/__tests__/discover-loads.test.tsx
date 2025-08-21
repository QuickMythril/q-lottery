/* @vitest-environment jsdom */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// Mock child lists so we don't hit network
vi.mock('../ActiveList', () => ({
  ActiveList: () => <div data-testid="active-list">Active</div>,
}));
vi.mock('../HistoryList', () => ({
  HistoryList: () => <div data-testid="history-list">History</div>,
}));

import Discover from '../index';

describe('Discover loads', () => {
  it('mounts Active immediately and mounts History only when expanded', () => {
    render(<Discover />);
    expect(screen.getByTestId('active-list')).toBeInTheDocument();
    expect(screen.queryByTestId('history-list')).toBeNull();
    fireEvent.click(screen.getByText('History'));
    expect(screen.getByTestId('history-list')).toBeInTheDocument();
  });
});
