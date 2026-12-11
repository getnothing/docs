import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { ConfigError } from './resolve.ts';
import type { DocsConfig } from './types.ts';

export const CONFIG_FILE = 'docs.config.ts';

function isConfigShaped(value: unknown): value is DocsConfig {
  return typeof value === 'object' && value !== null && 'project' in value && 'title' in value && 'repo' in value;
}

/** Imports `<root>/docs.config.ts` (Node strips its types) and returns its default export. */
export async function loadConfig(root: string): Promise<DocsConfig> {
  const file = join(root, CONFIG_FILE);
  if (!existsSync(file)) throw new ConfigError(`No ${CONFIG_FILE} found: expected ${file}`);
  const module: unknown = await import(`${pathToFileURL(file).href}?t=${Date.now()}`);
  const config = typeof module === 'object' && module !== null && 'default' in module ? module.default : undefined;
  if (!isConfigShaped(config)) {
    throw new ConfigError(`${file} has no default export: export default defineConfig({ … })`);
  }
  return config;
}
