import { readdir, readFile, stat } from 'node:fs/promises';
import { basename, join, relative, sep } from 'node:path';

import { ConfigError } from '../config/resolve.ts';
import type { GeneratedPage, ResolvedConfig } from '../config/types.ts';
import { localeRoute, type Locale } from '../i18n/locales.ts';
import { MESSAGES } from '../i18n/messages.ts';
import { highlight } from '../markdown/highlight.ts';
import { type Frontmatter, readFrontmatter } from './frontmatter.ts';
import { lastUpdated } from './git.ts';

export interface PageEntry {
  route: string;
  /** The page's language. */
  locale: Locale;
  /** The route of the same page in the default locale: what its translations share. */
  key: string;
  /** False for a page shown in the default locale's content because this locale has no translation of it. */
  translated: boolean;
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

/** Page files under `dir`, sorted; folders named in `skip` (other locales' content) are left out. */
async function listPageFiles(dir: string, skip: ReadonlySet<string> = new Set()): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    if (entry.isDirectory() && skip.has(entry.name)) continue;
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

async function contentPage(
  config: ResolvedConfig,
  contentDir: string,
  file: string,
  locale: Locale,
): Promise<PageEntry> {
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
  const key = fileToRoute(relativePath);
  const route = localeRoute(config, key, locale);
  const segments = relativePath.split(sep);
  const stem = basename(file).replace(PAGE_FILE, '');
  const fallbackTitle = humanize(stem === 'index' ? (segments.at(-2) ?? config.title) : stem);
  const title = frontmatter.title ?? firstHeading(body) ?? fallbackTitle;
  return {
    route,
    locale,
    key,
    translated: true,
    kind: 'content',
    file,
    title,
    description: frontmatter.description ?? null,
    frontmatter,
    sidebar:
      frontmatter.hidden === true || key === '/'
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

async function generatedPage(config: ResolvedConfig, page: GeneratedPage, locale: Locale): Promise<PageEntry> {
  const key = normalizeRoute(page.route);
  return {
    route: localeRoute(config, key, locale),
    locale,
    key,
    translated: true,
    kind: 'generated',
    file: page.module,
    title: page.title,
    description: page.description ?? null,
    frontmatter: page.seo ? { seo: page.seo } : {},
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

function special(kind: 'home' | 'not-found', route: string, title: string, locale: Locale): PageEntry {
  return {
    route,
    locale,
    key: route,
    translated: true,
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

/**
 * Every route of a site: home, content pages, changelog, generated pages and the 404, in the default locale, then
 * each other locale's: its translations, and the default locale's page where it has none. Fails on any collision, and
 * on a translation without a page in the default locale.
 */
export async function collectPages(config: ResolvedConfig): Promise<PageEntry[]> {
  const pages: PageEntry[] = [];
  const owners = new Map<string, string>();
  const add = (page: PageEntry, owner: string) => {
    const existing = owners.get(page.route);
    if (existing !== undefined) throw new ConfigError(`two pages on route ${page.route}: ${existing} and ${owner}`);
    owners.set(page.route, owner);
    pages.push(page);
  };
  const { defaultLocale } = config;
  const others = config.locales.filter((locale) => locale !== defaultLocale);
  const messages = MESSAGES[defaultLocale];

  if (config.home) add(special('home', '/', config.title, defaultLocale), 'the home page from docs.config.ts (home)');
  if (config.contentDir) {
    for (const file of await listPageFiles(config.contentDir, new Set(others))) {
      add(await contentPage(config, config.contentDir, file, defaultLocale), relative(config.root, file));
    }
  }
  if (config.changelog) {
    const changelog: PageEntry = {
      ...special('home', '/changelog/', messages.changelog, defaultLocale),
      kind: 'changelog',
      description: `Every release of ${config.title}: what changed in each version, newest first.`,
      file: config.changelog,
      sidebar: { group: null, order: UNORDERED, label: messages.changelog },
      editUrl: editUrl(config, relative(config.root, config.changelog)),
      updated: await lastUpdated(config.changelog),
    };
    add(changelog, relative(config.root, config.changelog));
  }
  /** Generated pages in the other locales, by locale and key. */
  const generatedTranslations = new Map<Locale, Map<string, GeneratedPage>>();
  if (config.pages) {
    const generated = await config.pages({ root: config.root, highlight, locales: config.locales, defaultLocale });
    for (const page of generated) {
      const locale = page.locale ?? defaultLocale;
      if (locale === defaultLocale) add(await generatedPage(config, page, locale), `generated page ${page.module}`);
    }
    for (const page of generated) {
      const locale = page.locale ?? defaultLocale;
      if (locale === defaultLocale) continue;
      const key = normalizeRoute(page.route);
      if (!config.locales.includes(locale)) {
        throw new ConfigError(`generated page ${key} is in ${locale}, which is not in locales`);
      }
      if (!pages.some((entry) => entry.kind === 'generated' && entry.key === key)) {
        throw new ConfigError(
          `generated page ${key} in ${locale} translates no page: ${defaultLocale} has nothing on ${key}`,
        );
      }
      const byKey = generatedTranslations.get(locale) ?? new Map<string, GeneratedPage>();
      if (byKey.has(key)) throw new ConfigError(`two generated pages on ${key} in ${locale}`);
      generatedTranslations.set(locale, byKey.set(key, page));
    }
  }
  add(special('not-found', '/404/', messages.notFound.title, defaultLocale), 'the 404 page');

  const originals = [...pages];
  for (const locale of others) {
    const translations = new Map<string, PageEntry>();
    const dir = config.contentDir ? join(config.contentDir, locale) : null;
    if (dir && (await isDirectory(dir))) {
      for (const file of await listPageFiles(dir)) {
        const page = await contentPage(config, dir, file, locale);
        const original = originals.find((entry) => entry.key === page.key && entry.kind === 'content');
        if (!original) {
          throw new ConfigError(
            `${relative(config.root, file)} translates no page: ${defaultLocale} has nothing on ${page.key}`,
          );
        }
        translations.set(page.key, page);
      }
    }
    const local = MESSAGES[locale];
    for (const original of originals) {
      const owner = `${locale} version of ${original.route}`;
      const translated = translations.get(original.key);
      if (translated) {
        add(translated, relative(config.root, translated.file ?? ''));
        continue;
      }
      const generated =
        original.kind === 'generated' ? generatedTranslations.get(locale)?.get(original.key) : undefined;
      if (generated) {
        add(await generatedPage(config, generated, locale), `generated page ${generated.module} in ${locale}`);
        continue;
      }
      const route = localeRoute(config, original.key, locale);
      if (original.kind === 'home') {
        const translation = config.translations[locale];
        add(
          {
            ...original,
            route,
            locale,
            translated: translation !== undefined,
            title: translation?.title ?? original.title,
          },
          owner,
        );
      } else if (original.kind === 'not-found') {
        add({ ...original, route, locale, title: local.notFound.title }, owner);
      } else if (original.kind === 'changelog') {
        const label = local.changelog;
        add(
          {
            ...original,
            route,
            locale,
            translated: false,
            title: label,
            sidebar: { group: null, order: UNORDERED, label },
          },
          owner,
        );
      } else {
        add({ ...original, route, locale, translated: false }, owner);
      }
    }
  }
  return pages;
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}
