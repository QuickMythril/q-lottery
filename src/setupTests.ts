import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  // Avoid leaking mounted components across tests (important for jsdom suites).
  if (typeof document !== 'undefined') cleanup();
});
