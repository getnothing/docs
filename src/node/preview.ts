import { join, resolve } from 'node:path';

import { preview as vitePreview, type PreviewServer } from 'vite';

import { loadConfig } from '../config/load.ts';
import { resolveConfig } from '../config/resolve.ts';

/** Serves a built site under its base, as GitHub Pages would. */
export async function preview(options: { root: string; out?: string; port?: number }): Promise<PreviewServer> {
  const root = resolve(options.root);
  const config = await resolveConfig(root, await loadConfig(root));
  return vitePreview({
    configFile: false,
    root,
    base: config.base,
    appType: 'mpa',
    build: { outDir: resolve(root, options.out ?? join('dist', 'site')) },
    preview: { port: options.port ?? 4173 },
  });
}
