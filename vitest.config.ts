import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['src/setupTests.ts'],
    include: [
      'src/**/*.test.ts',
      'src/**/*.test.tsx',
      'src/**/__tests__/**/*.{test,spec}.ts',
      'src/**/__tests__/**/*.{test,spec}.tsx',
    ],
    coverage: {
      enabled: false,
      provider: 'v8',
      exclude: [
        'scripts/**',
        'src/main.tsx',
        'src/App.tsx',
        'src/AppWrapper.tsx',
        'src/routes/**',
        'src/styles/**',
      ],
    },
  },
});
