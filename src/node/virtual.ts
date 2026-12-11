import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, relative, resolve } from 'node:path';

import type { Plugin, ViteDevServer } from 'vite';

import type { SiteData } from '../app/site-data.ts';
import type { GeneratedPage, ProjectId, ResolvedConfig } from '../config/types.ts';
import type { SidebarNode } from '../content/navigation.ts';
import { collectPages, type PageEntry } from '../content/routes.ts';
import { buildSidebar } from '../content/sidebar.ts';
import { findMonorepoRoot, readProjectVersions } from '../project-versions.ts';
import { packageFile } from './paths.ts';

const PREFIX = 'virtual:nothing-docs/';
const RESOLVED = `\0${PREFIX}`;
const EMPTY = `${PREFIX}empty`;

/** The data every page of the site shares, stripped of functions and of paths of the build machine. */
export function siteDataFor(
  config: ResolvedConfig,
  pages: PageEntry[],
  sidebar: SidebarNode[],
  versions: Partial<Record<ProjectId, string>>,
  iconCount: number,
): SiteData {
  const fromRoot = (path: string) => relative(config.root, path) || '.';
  return {
    config: {
      base: config.base,
      project: config.project,
      title: config.title,
      tagline: config.tagline,
      repo: config.repo,
      repoUrl: config.repoUrl,
      version: config.version,
      theme: config.theme,
      accent: config.accent,
      contentDir: config.contentDir === null ? null : fromRoot(config.contentDir),
      home: config.home,
      nav: config.nav,
      sidebar: config.sidebar,
      changelog: config.changelog === null ? null : fromRoot(config.changelog),
      static: config.static.map((entry) => ({ from: fromRoot(entry.from), to: entry.to })),
      llms: config.llms,
      editBranch: config.editBranch,
      siteUrl: config.siteUrl,
    },
    sidebar,
    pages: pages.map(({ route, kind, title, description, editUrl, updated }) => ({
      route,
      kind,
      title,
      description,
      editUrl,
      updated,
    })),
    versions,
    iconCount,
  };
}

function moduleFor(config: ResolvedConfig, page: PageEntry, generatedIndex: number): string {
  switch (page.kind) {
    case 'content':
    case 'changelog':
      return page.file ?? EMPTY;
    case 'generated':
      return `${PREFIX}page/${generatedIndex}`;
    case 'home':
      return config.home?.demo ? resolve(config.root, config.home.demo) : EMPTY;
    case 'not-found':
      return EMPTY;
  }
}

/** `export const routes = { '/route/': () => import('…'), … }`: one lazy import per page. */
export function routesModule(config: ResolvedConfig, pages: PageEntry[]): string {
  let generated = -1;
  const lines = pages.map((page) => {
    if (page.kind === 'generated') generated += 1;
    const module = moduleFor(config, page, generated);
    return `  ${JSON.stringify(page.route)}: () => import(${JSON.stringify(module)}),`;
  });
  return `export const routes = {\n${lines.join('\n')}\n};\n`;
}

/** A generated page: its module's default export, given `props` and each `imports` entry as a namespace prop. */
export function generatedPageModule(page: GeneratedPage, root: string): string {
  const namespaces = Object.entries(page.imports ?? {});
  return [
    `import { createElement } from 'react';`,
    `import Page from ${JSON.stringify(resolve(root, page.module))};`,
    ...namespaces.map(([, path], index) => `import * as __nd_ns${index} from ${JSON.stringify(resolve(root, path))};`),
    `const props = ${JSON.stringify(page.props ?? {})};`,
    `const namespaces = { ${namespaces.map(([name], index) => `${JSON.stringify(name)}: __nd_ns${index}`).join(', ')} };`,
    `export const toc = ${JSON.stringify(page.toc ?? [])};`,
    `export default function GeneratedPage(extra) {`,
    `  return createElement(Page, { ...props, ...namespaces, ...extra });`,
    `}`,
    '',
  ].join('\n');
}

/** The stylesheets: ui (tokens, base, components), the configured theme, then the docs shell. */
export function stylesModule(config: ResolvedConfig): string {
  return [
    `import '@getnothing/ui/styles.css';`,
    `import '@getnothing/ui/themes/${config.theme}.css';`,
    `import '${packageFile('styles/docs.css')}';`,
    '',
  ].join('\n');
}

async function readIconCount(): Promise<number> {
  const require = createRequire(import.meta.url);
  const metadata: unknown = JSON.parse(await readFile(require.resolve('@getnothing/icons/metadata.json'), 'utf8'));
  return Array.isArray(metadata) ? metadata.length : 0;
}

interface State {
  pages: PageEntry[];
  sidebar: SidebarNode[];
  versions: Partial<Record<ProjectId, string>>;
  iconCount: number;
}

/**
 * Serves the `virtual:nothing-docs/*` modules (site data, routes, styles, generated pages) and fills `routesByFile`
 * for the Markdown link rewriting. In dev, adding, removing or editing a content file recomputes them and reloads.
 */
export function nothingDocsPlugin(config: ResolvedConfig, routesByFile = new Map<string, string>()): Plugin {
  let state: Promise<State> | null = null;

  const compute = async (): Promise<State> => {
    const pages = await collectPages(config);
    routesByFile.clear();
    for (const page of pages) {
      if (page.file && (page.kind === 'content' || page.kind === 'changelog')) routesByFile.set(page.file, page.route);
    }
    const [versions, iconCount] = await Promise.all([
      readProjectVersions(findMonorepoRoot(config.root)),
      readIconCount(),
    ]);
    return { pages, sidebar: buildSidebar(pages, config.sidebar), versions, iconCount };
  };
  const current = () => (state ??= compute());

  const invalidate = (server: ViteDevServer) => {
    state = null;
    for (const environment of Object.values(server.environments)) {
      for (const [id, module] of environment.moduleGraph.idToModuleMap) {
        if (id.startsWith(RESOLVED)) environment.moduleGraph.invalidateModule(module);
      }
    }
    server.ws.send({ type: 'full-reload' });
  };

  return {
    name: 'nothing-docs',
    enforce: 'pre',
    async buildStart() {
      await current();
    },
    resolveId(id) {
      return id.startsWith(PREFIX) ? `\0${id}` : undefined;
    },
    async load(id) {
      if (!id.startsWith(RESOLVED)) return undefined;
      const name = id.slice(RESOLVED.length);
      if (name === 'styles') return stylesModule(config);
      if (name === 'empty') return 'export default function Empty() { return null; }\n';
      const { pages, sidebar, versions, iconCount } = await current();
      if (name === 'site')
        return `export default ${JSON.stringify(siteDataFor(config, pages, sidebar, versions, iconCount))};\n`;
      if (name === 'routes') return routesModule(config, pages);
      if (name.startsWith('page/')) {
        const generated = pages.filter((page) => page.kind === 'generated')[Number(name.slice('page/'.length))];
        if (generated?.generated) return generatedPageModule(generated.generated, config.root);
      }
      this.error(`unknown module ${PREFIX}${name}`);
    },
    configureServer(server) {
      const watched = [config.contentDir, config.changelog].filter((path) => path !== null);
      server.watcher.add(watched);
      const onFile = (file: string) => {
        if (watched.some((path) => file === path || file.startsWith(join(path, '/')))) invalidate(server);
      };
      server.watcher.on('add', onFile);
      server.watcher.on('unlink', onFile);
      server.watcher.on('change', onFile);
    },
  };
}
