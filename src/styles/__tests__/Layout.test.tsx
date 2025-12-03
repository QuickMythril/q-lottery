/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import Layout from '../Layout';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';

// Stub Outlet content
const Stub = () => <div>stub content</div>;

describe('Layout', () => {
  it('renders Outlet content', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Stub />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText(/stub content/i)).toBeInTheDocument();
  });
});
