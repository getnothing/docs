import { readdir, readFile } from 'node:fs/promises';
import { basename, join, relative, sep } from 'node:path';

import { ConfigError } from '../config/resolve.ts';
import type { GeneratedPage, ResolvedConfig } from '../config/types.ts';
import { highlight } from '../markdown/highlight.ts';
import { type Frontmatter, readFrontmatter } from './frontmatter.ts';
import { lastUpdated } from './git.ts';

export interface PageEntry {
  route: string;
  kind: 'content' | 'generated' | 'changelog' | 'home' | 'not-found';
  /** Absolute source path (content, changelog) or module path from the root (generated). */
  file: string | null;
  title: string;
  description: string | null;
  frontmatter: Frontmatter;
  /** `group` is a folder name (content) or a label (generated); `null` for top-level pages. */
  sidebar: { group: string | null; order: number; label: string } | null;
  generated?: GeneratedPage;
  editUrl: string | null;
  /** ISO date of the last commit, or `null`. */
  updated: string | null;
}

const PAGE_FILE = /\.mdx?$/i;
const UNORDERED = Number.MAX_SAFE_INTEGER;

/** `guides/Setup.MD` → `/guides/setup/`; `index` files map to their folder. */
export function fileToRoute(relativePath: string): string {
  const segments = relativePath
    .replace(PAGE_FILE, '')
    .split(/[\\/]/)
    .map((segment) => segment.trim().toLowerCase().replace(/\s+/g, '-'));
  if (segments.at(-1) === 'index') segments.pop();
  return segments.length === 0 ? '/' : `/${segments.join('/')}/`;
}

function normalizeRoute(route: string): string {
  const segments = route.split('/').filter(Boolean);
  return segments.length === 0 ? '/' : `/${segments.join('/')}/`;
}

function humanize(name: string): string {
  const words = name.replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

async function listPageFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listPageFiles(path)));
    else if (entry.isFile() && PAGE_FILE.test(entry.name)) files.push(path);
  }
  return files.sort();
}

function firstHeading(body: string): string | null {
  return /^#\s+(.+?)\s*#*\s*$/m.exec(body)?.[1] ?? null;
}

function editUrl(config: ResolvedConfig, path: string): string {
  return `${config.repoUrl}/edit/${config.editBranch}/${path.split(sep).join('/')}`;
}

async function contentPage(config: ResolvedConfig, contentDir: string, file: string): Promise<PageEntry> {
  const relativePath = relative(contentDir, file);
  let frontmatter: Frontmatter;
  let body: string;
  try {
    ({ data: frontmatter, body } = readFrontmatter(await readFile(file, 'utf8')));
  } catch (error) {
    throw new ConfigError(
      `invalid frontmatter in ${relative(config.root, file)}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const route = fileToRoute(relativePath);
  const segments = relativePath.split(sep);
  const stem = basename(file).replace(PAGE_FILE, '');
  const fallbackTitle = humanize(stem === 'index' ? (segments.at(-2) ?? config.title) : stem);
  const title = frontmatter.title ?? firstHeading(body) ?? fallbackTitle;
  return {
    route,
    kind: 'content',
    file,
    title,
    description: frontmatter.description ?? null,
    frontmatter,
    sidebar:
      frontmatter.hidden === true || route === '/'
        ? null
        : {
            group: segments.length > 1 ? (segments[0] ?? null) : null,
            order: frontmatter.order ?? UNORDERED,
            label: frontmatter.sidebar_label ?? title,
          },
    editUrl: editUrl(config, relative(config.root, file)),
    updated: await lastUpdated(file),
  };
}

async function generatedPage(config: ResolvedConfig, page: GeneratedPage): Promise<PageEntry> {
  return {
    route: normalizeRoute(page.route),
    kind: 'generated',
    file: page.module,
    title: page.title,
    description: page.description ?? null,
    frontmatter: {},
    sidebar:
      page.sidebar === false
        ? null
        : {
            group: page.sidebar?.group ?? null,
            order: page.sidebar?.order ?? UNORDERED,
            label: page.sidebar?.label ?? page.title,
          },
    generated: page,
    editUrl: page.editPath ? editUrl(config, page.editPath) : null,
    updated: page.editPath ? await lastUpdated(join(config.root, page.editPath)) : null,
  };
}

function special(kind: 'home' | 'not-found', route: string, title: string): PageEntry {
  return {
    route,
    kind,
    file: null,
    title,
    description: null,
    frontmatter: {},
    sidebar: null,
    editUrl: null,
    updated: null,
  };
}

/** Every route of a site: home, content pages, changelog, generated pages and the 404. Fails on any collision. */
export async function collectPages(config: ResolvedConfig): Promise<PageEntry[]> {
  const pages: PageEntry[] = [];
  const owners = new Map<string, string>();
  const add = (page: PageEntry, owner: string) => {
    const existing = owners.get(page.route);
    if (existing !== undefined) throw new ConfigError(`two pages on route ${page.route}: ${existing} and ${owner}`);
    owners.set(page.route, owner);
    pages.push(page);
  };

  if (config.home) add(special('home', '/', config.title), 'the home page from docs.config.ts (home)');
  if (config.contentDir) {
    for (const file of await listPageFiles(config.contentDir)) {
      add(await contentPage(config, config.contentDir, file), relative(config.root, file));
    }
  }
  if (config.changelog) {
    const changelog: PageEntry = {
      ...special('home', '/changelog/', 'Changelog'),
      kind: 'changelog',
      file: config.changelog,
      sidebar: { group: null, order: UNORDERED, label: 'Changelog' },
      editUrl: editUrl(config, relative(config.root, config.changelog)),
      updated: await lastUpdated(config.changelog),
    };
    add(changelog, relative(config.root, config.changelog));
  }
  if (config.pages) {
    for (const page of await config.pages({ root: config.root, highlight })) {
      add(await generatedPage(config, page), `generated page ${page.module}`);
    }
  }
  add(special('not-found', '/404/', 'Page not found'), 'the 404 page');
  return pages;
}
