/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DetailsPanel } from '../DetailsPanel';

describe('DetailsPanel', () => {
  it('renders placeholder content', () => {
    render(<DetailsPanel />);
    expect(screen.getByText(/Details panel/i)).toBeInTheDocument();
  });
});
