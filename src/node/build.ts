import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

import { build as viteBuild } from 'vite';

import { loadConfig } from '../config/load.ts';
import { ConfigError, resolveConfig } from '../config/resolve.ts';
import type { Locale, ResolvedConfig } from '../config/types.ts';
import { lineDates } from '../content/git.ts';
import { breadcrumbs } from '../content/navigation.ts';
import { collectPages, type PageEntry } from '../content/routes.ts';
import { buildSidebars } from '../content/sidebar.ts';
import { absoluteUrl } from '../i18n/head.ts';
import { MESSAGES } from '../i18n/messages.ts';
import { documentsFromHtml, serializeIndex, type SearchDocument } from '../search/documents.ts';
import { withBase } from '../url.ts';
import { auditPage } from './audit.ts';
import { atomFeed, releaseDates, releasesFromHtml } from './feed.ts';
import {
  ICON_FILES,
  isIndexed,
  isListed,
  llmsFile,
  llmsTxt,
  robotsTxt,
  routeFile,
  searchIndexFile,
  sitemap,
  sitemapEntries,
} from './files.ts';
import { shell } from './html.ts';
import { siteIcons } from './icons.ts';
import { checkLinks } from './links-check.ts';
import { renderOgImage } from './og-image.ts';
import { entryAssets, isManifest, loadServerEntry } from './prerender.ts';
import { duplicateDescriptions, headTags, localConfig, ogImageFile, pageHead, type PageHead } from './seo.ts';
import { themeBackground } from './theme-colors.ts';
import { createViteConfig, workDir } from './vite-config.ts';

export interface BuildResult {
  outDir: string;
  routes: string[];
  warnings: string[];
}

export interface BuildOptions {
  root: string;
  /** Output directory, relative to the root (default `dist/site`). */
  out?: string;
  /** Environment read for `PAGES_BASE_PATH` (default `process.env`). */
  env?: NodeJS.ProcessEnv;
}

const toPosix = (path: string) => path.split(sep).join('/');

/** Every file under `dir`, as `[path relative to dir (posix), absolute path]`. */
function walk(dir: string): Array<[string, string]> {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const absolute = join(entry.parentPath, entry.name);
      return [toPosix(relative(dir, absolute)), absolute];
    });
}

/** The `static` entries as output path → source file. */
function staticFiles(config: ResolvedConfig): Map<string, string> {
  const files = new Map<string, string>();
  for (const entry of config.static) {
    if (!existsSync(entry.from)) throw new ConfigError(`static: ${entry.from} does not exist`);
    const target = toPosix(entry.to).replace(/^\.?\/*/, '');
    if (statSync(entry.from).isDirectory()) {
      for (const [path, source] of walk(entry.from))
        files.set(target ? `${target.replace(/\/$/, '')}/${path}` : path, source);
    } else {
      files.set(target === '' || target.endsWith('/') ? `${target}${basename(entry.from)}` : target, entry.from);
    }
  }
  return files;
}

function collisions(statics: Map<string, string>, generated: Iterable<string>): void {
  const clashes = [...generated].filter((path) => statics.has(path));
  if (clashes.length > 0) {
    throw new ConfigError(
      `static files collide with generated ones: ${clashes.join(', ')}. Rename them or turn the generated file off.`,
    );
  }
}

/** The fonts the first paint of a theme needs: the site theme's Recursive, Latin subset. */
function firstPaintFonts(config: ResolvedConfig, clientFiles: Iterable<string>): string[] {
  if (config.theme !== 'site') return [];
  return [...clientFiles]
    .filter((path) => /(^|\/)recursive-latin-full-normal[-.][^/]*\.woff2$/.test(path))
    .map((path) => config.base + path);
}

/** Renders the Open Graph image of every listed page, in the page's language. */
async function ogImages(
  config: ResolvedConfig,
  pages: Array<{ page: PageEntry; head: PageHead; section: string }>,
): Promise<Map<string, Buffer>> {
  const images = new Map<string, Buffer>();
  const host = new URL(config.siteUrl).host;
  for (const { page, head, section } of pages) {
    const home = page.kind === 'home';
    const local = localConfig(config, page.locale);
    const messages = MESSAGES[head.language];
    images.set(
      ogImageFile(page.route),
      await renderOgImage({
        title: home ? local.title : page.title,
        description: head.description,
        project: local.title,
        section,
        version: config.version,
        address: host + (config.base === '/' && page.route === '/' ? '' : withBase(config.base, page.route)),
        accent: config.accent,
        accentInk: config.accentForeground,
        home,
        labels: {
          live: messages.home.live,
          project: messages.home.project,
          revision: messages.home.revision,
          licence: messages.home.licence,
          sheet: messages.og.sheet,
        },
      }),
    );
  }
  return images;
}

/**
 * Builds the site: client and server bundles, every page prerendered with its head, link preview images, icons,
 * sitemap, robots.txt, changelog feed, llms.txt, search index and static files.
 */
export async function build(options: BuildOptions): Promise<BuildResult> {
  const root = resolve(options.root);
  const config = await resolveConfig(root, await loadConfig(root), options.env ?? process.env);
  // From the resolved root (symlinks resolved), so it compares with the config's paths.
  const outDir = resolve(config.root, options.out ?? join('dist', 'site'));
  if (config.root === outDir || config.root.startsWith(outDir + sep)) {
    throw new ConfigError(`the output directory ${outDir} would contain the site's sources: choose another --out`);
  }

  const pages = await collectPages(config);
  // The output directory is emptied before writing: it must not hold anything the site is built from.
  const sources = [
    config.contentDir,
    config.changelog,
    ...config.static.map((entry) => entry.from),
    ...pages.flatMap((page) => (page.file === null ? [] : [resolve(config.root, page.file)])),
  ].filter((source): source is string => source !== null);
  const overwritten = sources.find((source) => source === outDir || source.startsWith(outDir + sep));
  if (overwritten !== undefined) {
    throw new ConfigError(
      `the output directory ${outDir} would overwrite ${relative(config.root, overwritten)}: choose another --out`,
    );
  }
  const byRoute = new Map(pages.map((page) => [page.route, page]));
  const listed = pages.filter(isListed);
  const sidebars = buildSidebars(config, pages);
  const statics = staticFiles(config);
  // A robots.txt among the static files replaces the generated one.
  const robots = !statics.has('robots.txt');
  const known = [
    ...pages.map((page) => routeFile(page.route)),
    'sitemap.xml',
    ...config.locales.map((locale) => searchIndexFile(config, locale)),
    ...(config.llms ? config.locales.map((locale) => llmsFile(config, locale)) : []),
    '.nojekyll',
    'site.webmanifest',
    ...Object.values(ICON_FILES),
    ...(config.changelog ? ['changelog.xml'] : []),
    ...(config.seo.images ? pages.filter(isIndexed).map((page) => ogImageFile(page.route)) : []),
  ];
  collisions(statics, known);

  const work = workDir(config);
  // Fresh folders per build: Node caches imported modules by URL, so a second build in the same process (or into a
  // shared node_modules) would otherwise get the first build's server entry, and with it a second React; and builds
  // sharing a node_modules (worktrees, test fixtures) would empty each other's client bundle.
  const id = `${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const serverDir = join(work, `server-${id}`);
  const clientDir = join(work, `client-${id}`);
  try {
    await viteBuild(createViteConfig(config, 'client', { clientDir }));
    await viteBuild(createViteConfig(config, 'ssr', { serverDir }));
    const manifestFile = join(clientDir, '.vite', 'manifest.json');
    const manifest: unknown = JSON.parse(readFileSync(manifestFile, 'utf8'));
    if (!isManifest(manifest)) throw new Error(`${manifestFile} is not a Vite manifest`);
    const assets = entryAssets(manifest, config.base);
    const clientFiles = new Map(walk(clientDir).filter(([path]) => !path.startsWith('.vite/')));
    const fonts = firstPaintFonts(config, clientFiles.keys());
    const background = await themeBackground(config.theme);
    const searchable = listed.some((page) => page.kind !== 'home');
    const warnings: string[] = [];
    const output = new Map<string, string | Buffer>();
    const rendered: Array<{ route: string; html: string }> = [];
    // One index per locale: its translations and the pages it shows untranslated, under its own routes.
    const documents = new Map<Locale, SearchDocument[]>(config.locales.map((locale) => [locale, []]));
    const heads: Array<{ page: PageEntry; head: PageHead; section: string; body: string }> = [];
    try {
      const server = await loadServerEntry(join(serverDir, 'entry-server.js'));
      for (const route of server.routeList) {
        const result = await server.render(route);
        const page = byRoute.get(result.route);
        if (!page) throw new Error(`no page for route ${result.route}`);
        const crumbs = breadcrumbs(sidebars[page.locale] ?? [], page.route);
        const { head, warnings: headWarnings } = pageHead({
          config,
          page,
          html: result.html,
          crumbs,
          searchable,
          locale: result.locale,
        });
        // A page shown untranslated is the original's markup: the original's audit covers it.
        warnings.push(...headWarnings, ...(page.translated ? auditPage(page.route, result.html) : []));
        const messages = MESSAGES[head.language];
        const name = localConfig(config, page.locale).title;
        const html = shell({
          lang: result.locale.lang,
          head: headTags(head, { name, feedTitle: messages.og.feed(name) }, result.locale),
          base: config.base,
          theme: config.theme,
          accent: config.accent,
          accentForeground: config.accentForeground,
          background,
          css: assets.css,
          preload: assets.preload,
          fonts,
          entry: assets.entry,
          route: result.route,
          body: result.html,
        });
        output.set(routeFile(route), html);
        rendered.push({ route, html });
        if (isListed(page) && result.status === 200) {
          documents.get(page.locale)?.push(...documentsFromHtml({ route, title: page.title }, result.html));
          const section =
            page.kind === 'home'
              ? messages.og.manual
              : (crumbs.at(-1)?.label ??
                (page.kind === 'changelog' ? messages.og.changelog : messages.og.documentation));
          if (page.translated) heads.push({ page, head, section, body: result.html });
        }
      }
    } finally {
      rmSync(serverDir, { recursive: true, force: true });
    }
    warnings.push(
      ...duplicateDescriptions(heads.map(({ page, head }) => ({ route: page.route, description: head.description }))),
    );

    for (const [locale, entries] of documents) output.set(searchIndexFile(config, locale), serializeIndex(entries));
    output.set('sitemap.xml', sitemap(config.siteUrl, config.base, sitemapEntries(config, pages)));
    if (robots) output.set('robots.txt', robotsTxt(absoluteUrl(config, '/sitemap.xml')));
    if (config.llms) {
      for (const locale of config.locales) output.set(llmsFile(config, locale), llmsTxt(config, pages, locale));
    }
    // The feed follows the default locale's changelog: release notes are written once, in its language.
    const changelog = heads.find(({ page }) => page.kind === 'changelog' && page.locale === config.defaultLocale);
    if (config.changelog && changelog) {
      const source = readFileSync(config.changelog, 'utf8');
      output.set(
        'changelog.xml',
        atomFeed({
          project: config.title,
          page: absoluteUrl(config, changelog.page.route),
          self: absoluteUrl(config, '/changelog.xml'),
          releases: releasesFromHtml(changelog.body),
          dates: releaseDates(source, await lineDates(config.changelog)),
          fallbackDate: changelog.page.updated ?? new Date().toISOString(),
        }),
      );
    }
    for (const [path, content] of await siteIcons(config, background.light)) output.set(path, content);
    if (config.seo.images) for (const [path, image] of await ogImages(config, heads)) output.set(path, image);
    output.set('.nojekyll', '');

    collisions(statics, [...output.keys(), ...clientFiles.keys()]);

    const broken = checkLinks(
      rendered,
      config.base,
      new Set([...output.keys(), ...clientFiles.keys(), ...statics.keys()]),
    );
    if (broken.length > 0) {
      throw new Error(`broken links:\n${broken.map((link) => `  ${link.from} → ${link.href}`).join('\n')}`);
    }

    rmSync(outDir, { recursive: true, force: true });
    const write = (path: string, write: (file: string) => void) => {
      const file = join(outDir, path);
      mkdirSync(dirname(file), { recursive: true });
      write(file);
    };
    for (const [path, content] of output) write(path, (file) => writeFileSync(file, content));
    for (const [path, source] of clientFiles) write(path, (file) => cpSync(source, file));
    for (const [path, source] of statics) write(path, (file) => cpSync(source, file));

    return { outDir, routes: rendered.map((page) => page.route), warnings };
  } finally {
    rmSync(clientDir, { recursive: true, force: true });
  }
}
