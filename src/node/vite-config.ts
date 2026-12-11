import { join } from 'node:path';

import mdx from '@mdx-js/rollup';
import react from '@vitejs/plugin-react';
import type { BuildEnvironmentOptions, InlineConfig, Plugin, PluginOption } from 'vite';

import type { ResolvedConfig } from '../config/types.ts';
import { mdxOptions } from '../markdown/pipeline.ts';
import { packageFile } from './paths.ts';
import { nothingDocsPlugin } from './virtual.ts';

// `'use client'` directives of bundled packages mean nothing to a static build.
type Onwarn = NonNullable<NonNullable<BuildEnvironmentOptions['rollupOptions']>['onwarn']>;
// and icons that are both in the dynamic loader map and imported directly are expected.
const QUIET = new Set(['MODULE_LEVEL_DIRECTIVE', 'INEFFECTIVE_DYNAMIC_IMPORT']);
const onwarn: Onwarn = (warning, warn) => {
  if (!warning.code || !QUIET.has(warning.code)) warn(warning);
};

/** Where builds put their intermediate client and server bundles. */
export function workDir(config: ResolvedConfig): string {
  return join(config.root, 'node_modules', '.nothing-docs');
}

/**
 * A site can import React and every getnothing package this one depends on (ui, icons) without depending on them:
 * icons cannot depend on ui, which depends on icons, and the cli has no React. Resolved from the site first, then from
 * this package.
 */
const FALLBACK = /^(@getnothing\/|react$|react\/|react-dom$|react-dom\/)/;

function getnothingPackages(): Plugin {
  const from = packageFile('index');
  return {
    name: 'nothing-docs:getnothing-packages',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!FALLBACK.test(source) || importer === from) return null;
      const own = await this.resolve(source, importer, { ...options, skipSelf: true });
      return own ?? this.resolve(source, from, { ...options, skipSelf: true });
    },
  };
}

/** The whole Vite configuration of a site; user Vite configs are not read (v1). */
export function createViteConfig(
  config: ResolvedConfig,
  mode: 'dev' | 'client' | 'ssr',
  options: { serverDir?: string; clientDir?: string } = {},
): InlineConfig {
  const routesByFile = new Map<string, string>();
  const plugins: PluginOption[] = [
    { enforce: 'pre', ...mdx({ ...mdxOptions(config, routesByFile), include: /\.mdx?$/ }) },
    react({ include: /\.(mdx?|[jt]sx?)$/ }),
    nothingDocsPlugin(config, routesByFile),
    getnothingPackages(),
  ];
  const base: InlineConfig = {
    configFile: false,
    root: config.root,
    base: config.base,
    appType: 'custom',
    logLevel: mode === 'dev' ? 'info' : 'warn',
    publicDir: false,
    plugins,
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: [
        { find: /^storybook\/test$/, replacement: packageFile('stubs/storybook-test') },
        // Generated pages import this package's components; the site need not depend on it (ui does not: a cycle).
        { find: /^@getnothing\/docs$/, replacement: packageFile('index') },
      ],
    },
    ssr: { noExternal: ['@getnothing/docs'] },
  };
  if (mode === 'client') {
    return {
      ...base,
      build: {
        outDir: options.clientDir ?? join(workDir(config), 'client'),
        emptyOutDir: true,
        manifest: true,
        rollupOptions: { input: packageFile('app/entry-client'), onwarn },
      },
    };
  }
  if (mode === 'ssr') {
    return {
      ...base,
      // Everything is bundled: the site's root need not depend on what @getnothing/docs imports.
      ssr: { noExternal: true },
      build: {
        outDir: options.serverDir ?? join(workDir(config), 'server'),
        emptyOutDir: true,
        ssr: packageFile('app/entry-server'),
        rollupOptions: { output: { entryFileNames: 'entry-server.js' }, onwarn },
      },
    };
  }
  return base;
}
