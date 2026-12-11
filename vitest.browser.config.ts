import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['test/browser.test.ts', 'test/catalog.test.ts', 'test/lighthouse.test.ts'],
    testTimeout: 60_000,
    hookTimeout: 180_000,
    // One file at a time: Lighthouse measures the page's main thread, which other browsers on the machine would slow.
    fileParallelism: false,
  },
});
