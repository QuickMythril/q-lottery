/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Routes as AppRoutes } from '../Routes';

// Mock AppWrapper and App to simplify render
vi.mock('../../AppWrapper', () => ({
  AppWrapper: () => <div>app wrapper</div>,
}));
vi.mock('../../App', () => ({
  __esModule: true,
  default: () => <div>app root</div>,
}));

describe('Routes', () => {
  it('renders the root app', () => {
    render(<AppRoutes />);
    expect(screen.getByText(/app wrapper/i)).toBeInTheDocument();
  });
});
