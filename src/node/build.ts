import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';

import { build as viteBuild } from 'vite';

import { loadConfig } from '../config/load.ts';
import { ConfigError, resolveConfig } from '../config/resolve.ts';
import type { Locale, ResolvedConfig } from '../config/types.ts';
import { collectPages } from '../content/routes.ts';
import { documentsFromHtml, serializeIndex, type SearchDocument } from '../search/documents.ts';
import { isListed, llmsFile, llmsTxt, routeFile, searchIndexFile, sitemap, sitemapEntries } from './files.ts';
import { shell } from './html.ts';
import { checkLinks } from './links-check.ts';
import { entryAssets, isManifest, loadServerEntry } from './prerender.ts';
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

/** Builds the site: client and server bundles, every page prerendered, sitemap, llms.txt, search index, static files. */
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
  const statics = staticFiles(config);
  const indexes = config.locales.map((locale) => searchIndexFile(config, locale));
  const llms = config.llms ? config.locales.map((locale) => llmsFile(config, locale)) : [];
  const known = [...pages.map((page) => routeFile(page.route)), 'sitemap.xml', ...indexes, ...llms, '.nojekyll'];
  collisions(statics, known);

  const work = workDir(config);
  // A fresh folder per build: Node caches imported modules by URL, so a second build in the same process (or into a
  // shared node_modules) would otherwise get the first build's server entry, and with it a second React.
  const serverDir = join(work, `server-${process.pid}-${Date.now()}`);
  await viteBuild(createViteConfig(config, 'client'));
  await viteBuild(createViteConfig(config, 'ssr', { serverDir }));
  const manifestFile = join(work, 'client', '.vite', 'manifest.json');
  const manifest: unknown = JSON.parse(readFileSync(manifestFile, 'utf8'));
  if (!isManifest(manifest)) throw new Error(`${manifestFile} is not a Vite manifest`);
  const assets = entryAssets(manifest, config.base);
  const output = new Map<string, string>();
  const rendered: Array<{ route: string; html: string }> = [];
  // One index per locale: its translations and the pages it shows untranslated, under its own routes.
  const documents = new Map<Locale, SearchDocument[]>(config.locales.map((locale) => [locale, []]));
  try {
    const server = await loadServerEntry(join(serverDir, 'entry-server.js'));
    for (const route of server.routeList) {
      const result = await server.render(route);
      const html = shell({
        locale: result.locale,
        title: result.title,
        description: result.description,
        base: config.base,
        theme: config.theme,
        accent: config.accent,
        accentForeground: config.accentForeground,
        css: assets.css,
        preload: assets.preload,
        entry: assets.entry,
        route: result.route,
        body: result.html,
      });
      output.set(routeFile(route), html);
      rendered.push({ route, html });
      const page = byRoute.get(route);
      if (page && isListed(page) && result.status === 200) {
        documents.get(page.locale)?.push(...documentsFromHtml({ route, title: page.title }, result.html));
      }
    }
  } finally {
    rmSync(serverDir, { recursive: true, force: true });
  }

  for (const [locale, entries] of documents) output.set(searchIndexFile(config, locale), serializeIndex(entries));
  output.set('sitemap.xml', sitemap(config.siteUrl, config.base, sitemapEntries(config, pages)));
  if (config.llms) {
    for (const locale of config.locales) output.set(llmsFile(config, locale), llmsTxt(config, pages, locale));
  }
  output.set('.nojekyll', '');

  const clientFiles = new Map(walk(join(work, 'client')).filter(([path]) => !path.startsWith('.vite/')));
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

  return { outDir, routes: rendered.map((page) => page.route), warnings: [] };
}
