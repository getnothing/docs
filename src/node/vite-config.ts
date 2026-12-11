import { join } from 'node:path';

import mdx from '@mdx-js/rollup';
import react from '@vitejs/plugin-react';
import type { InlineConfig, PluginOption } from 'vite';

import type { ResolvedConfig } from '../config/types.ts';
import { mdxOptions } from '../markdown/pipeline.ts';
import { packageFile } from './paths.ts';
import { nothingDocsPlugin } from './virtual.ts';

/** Where builds put their intermediate client and server bundles. */
export function workDir(config: ResolvedConfig): string {
  return join(config.root, 'node_modules', '.nothing-docs');
}

/** The whole Vite configuration of a site; user Vite configs are not read (v1). */
export function createViteConfig(config: ResolvedConfig, mode: 'dev' | 'client' | 'ssr'): InlineConfig {
  const routesByFile = new Map<string, string>();
  const plugins: PluginOption[] = [
    { enforce: 'pre', ...mdx({ ...mdxOptions(config, routesByFile), include: /\.mdx?$/ }) },
    react({ include: /\.(mdx?|[jt]sx?)$/ }),
    nothingDocsPlugin(config, routesByFile),
  ];
  const base: InlineConfig = {
    configFile: false,
    root: config.root,
    base: config.base,
    appType: 'custom',
    logLevel: mode === 'dev' ? 'info' : 'warn',
    plugins,
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: { 'storybook/test': packageFile('stubs/storybook-test') },
    },
    ssr: { noExternal: ['@getnothing/docs'] },
  };
  if (mode === 'client') {
    return {
      ...base,
      build: {
        outDir: join(workDir(config), 'client'),
        emptyOutDir: true,
        manifest: true,
        rollupOptions: { input: packageFile('app/entry-client') },
      },
    };
  }
  if (mode === 'ssr') {
    return {
      ...base,
      build: { outDir: join(workDir(config), 'server'), emptyOutDir: true, ssr: packageFile('app/entry-server') },
    };
  }
  return base;
}
