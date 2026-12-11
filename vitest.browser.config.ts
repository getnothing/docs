import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['test/browser.test.ts', 'test/catalog.test.ts'],
    testTimeout: 60_000,
    hookTimeout: 180_000,
  },
});
