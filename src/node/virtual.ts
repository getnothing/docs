import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, relative, resolve } from 'node:path';

import type { Plugin, ViteDevServer } from 'vite';

import type { SiteData } from '../app/site-data.ts';
import { ConfigError } from '../config/resolve.ts';
import type { GeneratedPage, ProjectId, ResolvedConfig } from '../config/types.ts';
import type { SidebarNode } from '../content/navigation.ts';
import { collectPages, type PageEntry } from '../content/routes.ts';
import { buildSidebars } from '../content/sidebar.ts';
import type { Locale } from '../i18n/locales.ts';
import { findMonorepoRoot, readProjectVersions } from '../project-versions.ts';
import { packageFile } from './paths.ts';

const PREFIX = 'virtual:nothing-docs/';
const RESOLVED = `\0${PREFIX}`;
const EMPTY = `${PREFIX}empty`;

/** The data every page of the site shares, stripped of functions and of paths of the build machine. */
export function siteDataFor(
  config: ResolvedConfig,
  pages: PageEntry[],
  sidebars: Partial<Record<Locale, SidebarNode[]>>,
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
      accentForeground: config.accentForeground,
      css: config.css === null ? null : fromRoot(config.css),
      contentDir: config.contentDir === null ? null : fromRoot(config.contentDir),
      home: config.home,
      nav: config.nav,
      sidebar: config.sidebar,
      changelog: config.changelog === null ? null : fromRoot(config.changelog),
      static: config.static.map((entry) => ({ from: fromRoot(entry.from), to: entry.to })),
      llms: config.llms,
      editBranch: config.editBranch,
      siteUrl: config.siteUrl,
      locales: config.locales,
      defaultLocale: config.defaultLocale,
      translations: config.translations,
      seo: { ...config.seo, favicon: config.seo.favicon === null ? null : fromRoot(config.seo.favicon) },
    },
    sidebar: sidebars[config.defaultLocale] ?? [],
    sidebars,
    pages: pages.map(({ route, locale, key, translated, kind, title, description, editUrl, updated }) => ({
      route,
      locale,
      key,
      translated,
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

/**
 * The generated pages with a module of their own: the default locale's, and each translation (its own props). A page
 * shown untranslated uses its original's.
 */
const generatedPages = (config: ResolvedConfig, pages: PageEntry[]) =>
  pages.filter((page) => page.kind === 'generated' && (page.locale === config.defaultLocale || page.translated));

function moduleFor(config: ResolvedConfig, page: PageEntry, generated: PageEntry[]): string {
  switch (page.kind) {
    case 'content':
    case 'changelog':
      return page.file ?? EMPTY;
    case 'generated': {
      const own = generated.findIndex((entry) => entry.route === page.route);
      const index =
        own === -1
          ? generated.findIndex((entry) => entry.key === page.key && entry.locale === config.defaultLocale)
          : own;
      return `${PREFIX}page/${index}`;
    }
    case 'home':
      return config.home?.demo ? resolve(config.root, config.home.demo) : EMPTY;
    case 'not-found':
      return EMPTY;
  }
}

/** `export const routes = { '/route/': () => import('…'), … }`: one lazy import per page. */
export function routesModule(config: ResolvedConfig, pages: PageEntry[]): string {
  const generated = generatedPages(config, pages);
  const lines = pages.map((page) => {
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

// Virtual modules have no importer on disk: what they import is resolved from this package, never from the site's
// root, which under pnpm need not depend on ui, icons or the font.
const require = createRequire(import.meta.url);

/** The stylesheets: the theme's font, ui (tokens, base, components), the theme, then the docs shell. */
export function stylesModule(config: ResolvedConfig): string {
  return [
    // The site theme is set in Recursive (its MONO axis for code); other themes name system or local fonts.
    config.theme === 'site' ? `import '${require.resolve('@fontsource-variable/recursive/full.css')}';` : '',
    `import '${require.resolve('@getnothing/ui/styles.css')}';`,
    `import '${require.resolve(`@getnothing/ui/themes/${config.theme}.css`)}';`,
    `import '${packageFile('styles/docs.css')}';`,
    config.css ? `import '${config.css}';` : '',
    '',
  ]
    .filter(Boolean)
    .join('\n');
}

async function readIconMetadata(): Promise<Array<{ name: string; componentName: string }>> {
  const metadata: unknown = JSON.parse(await readFile(require.resolve('@getnothing/icons/metadata.json'), 'utf8'));
  if (!Array.isArray(metadata)) return [];
  const items: unknown[] = metadata;
  return items.filter(
    (icon): icon is { name: string; componentName: string } =>
      typeof icon === 'object' &&
      icon !== null &&
      'name' in icon &&
      'componentName' in icon &&
      typeof icon.name === 'string' &&
      typeof icon.componentName === 'string',
  );
}

/**
 * `export const icons = { name: Component }` for the icons the home features name, imported statically: only those
 * reach the bundle. An unknown name fails the build.
 */
export function iconsModule(config: ResolvedConfig, metadata: Array<{ name: string; componentName: string }>): string {
  const byName = new Map(metadata.map((icon) => [icon.name, icon.componentName]));
  const features = [
    ...(config.home?.features ?? []),
    ...Object.values(config.translations).flatMap((translation) => translation.home?.features ?? []),
  ];
  const names = [...new Set(features.flatMap((feature) => (feature.icon ? [feature.icon] : [])))];
  const unknown = names.filter((name) => !byName.has(name));
  if (unknown.length > 0)
    throw new ConfigError(`home.features: unknown icon ${unknown.map((name) => `"${name}"`).join(', ')}`);
  const components = names.map((name) => byName.get(name) ?? '');
  return [
    components.length > 0 ? `import { ${components.join(', ')} } from '${require.resolve('@getnothing/icons')}';` : '',
    `export const icons = { ${names.map((name, index) => `${JSON.stringify(name)}: ${components[index]}`).join(', ')} };`,
    '',
  ].join('\n');
}

interface State {
  pages: PageEntry[];
  sidebars: Partial<Record<Locale, SidebarNode[]>>;
  versions: Partial<Record<ProjectId, string>>;
  icons: Array<{ name: string; componentName: string }>;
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
    // A translation's file gives its own route; a page shown untranslated keeps its file's route in the default locale.
    for (const page of pages) {
      if (page.file && page.translated && (page.kind === 'content' || page.kind === 'changelog'))
        routesByFile.set(page.file, page.route);
    }
    const [versions, icons] = await Promise.all([
      readProjectVersions(findMonorepoRoot(config.root)),
      readIconMetadata(),
    ]);
    return { pages, sidebars: buildSidebars(config, pages), versions, icons };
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
      const { pages, sidebars, versions, icons } = await current();
      if (name === 'icons') return iconsModule(config, icons);
      if (name === 'site')
        return `export default ${JSON.stringify(siteDataFor(config, pages, sidebars, versions, icons.length))};\n`;
      if (name === 'routes') return routesModule(config, pages);
      if (name.startsWith('page/')) {
        const generated = generatedPages(config, pages)[Number(name.slice('page/'.length))];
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
