import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.ts'],
    exclude: ['test/browser.test.ts', 'test/catalog.test.ts', 'test/lighthouse.test.ts', '**/node_modules/**'],
    testTimeout: 30000,
    setupFiles: ['./vitest.setup.ts'],
    // Builds load their server bundle with import(); it must run in Node as the CLI runs it, not in Vitest's module
    // runner, whose copy of the entry would not be the one its chunks import (two Reacts).
    server: { deps: { external: [/\/\.nothing-docs\//] } },
  },
});
