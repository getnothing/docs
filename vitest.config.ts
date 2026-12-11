import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.ts'],
    exclude: ['test/browser.test.ts', '**/node_modules/**'],
    testTimeout: 30000,
    setupFiles: ['./vitest.setup.ts'],
  },
});
