/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Banner } from '../Banner';

describe('Banner', () => {
  it('renders children content', () => {
    render(
      <Banner kind="info">
        <span>hello banner</span>
      </Banner>
    );
    expect(screen.getByText(/hello banner/i)).toBeInTheDocument();
  });
});
