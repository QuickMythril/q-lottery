/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { Toaster } from '../Toaster';
import { toast } from '../toastBus';

describe('Toaster', () => {
  it('renders toasts and auto-hides', async () => {
    render(<Toaster />);
    act(() => {
      toast('Hello world', 'info');
    });
    expect(await screen.findByText('Hello world')).toBeInTheDocument();
    await waitFor(
      async () =>
        expect(screen.queryByText('Hello world')).not.toBeInTheDocument(),
      { timeout: 4000 }
    );
  });
});
