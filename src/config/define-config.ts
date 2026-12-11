import type { DocsConfig } from './types.ts';

/** Identity function that types a `docs.config.ts`. */
export function defineConfig(config: DocsConfig): DocsConfig {
  return config;
}
