import type { ResolvedConfig } from '../config/types.ts';
import type { PageEntry } from '../content/routes.ts';
import { absoluteUrl, translatedVersions } from '../i18n/head.ts';
import { LOCALES, localePrefix, type Locale } from '../i18n/locales.ts';
import { withBase } from '../url.ts';

const escapeXml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const NOT_FOUND = new RegExp(`^/(?:(?:${LOCALES.join('|')})/)?404/$`);

/**
 * Output file of a route: `/` → `index.html`, `/404/` → `404.html`, `/fr/404/` → `fr/404.html`,
 * `/a/b/` → `a/b/index.html`.
 */
export function routeFile(route: string): string {
  if (NOT_FOUND.test(route)) return `${route.slice(1, -1)}.html`;
  return `${route.slice(1)}index.html`;
}

/** Pages listed in the search index: not hidden, not the 404. */
export function isListed(page: PageEntry): boolean {
  return page.kind !== 'not-found' && page.frontmatter.hidden !== true;
}

/** Pages listed in the sitemap and `llms.txt`: listed, and in their own language (not shown untranslated). */
export function isIndexed(page: PageEntry): boolean {
  return isListed(page) && page.translated;
}

export interface SitemapEntry {
  route: string;
  /** The page in every language it is translated into, and `x-default`. */
  alternates?: Array<{ hreflang: string; href: string }>;
}

/** The sitemap; entries with alternates carry them as `xhtml:link` (Google's multilingual sitemaps). */
export function sitemap(siteUrl: string, base: string, entries: Array<string | SitemapEntry>): string {
  const origin = siteUrl.replace(/\/+$/, '');
  const urls = entries.map((entry) => {
    const { route, alternates = [] } = typeof entry === 'string' ? { route: entry } : entry;
    const loc = `<loc>${escapeXml(origin + withBase(base, route))}</loc>`;
    if (alternates.length === 0) return `  <url>${loc}</url>`;
    const links = alternates.map(
      (link) =>
        `    <xhtml:link rel="alternate" hreflang="${escapeXml(link.hreflang)}" href="${escapeXml(link.href)}"/>`,
    );
    return `  <url>\n    ${loc}\n${links.join('\n')}\n  </url>`;
  });
  const multilingual = urls.some((url) => url.includes('xhtml:link'));
  const namespaces = `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${multilingual ? ' xmlns:xhtml="http://www.w3.org/1999/xhtml"' : ''}`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${namespaces}>\n${urls.join('\n')}\n</urlset>\n`;
}

/** The sitemap's entries: every indexed page of every locale, with its translations as alternates. */
export function sitemapEntries(config: ResolvedConfig, pages: PageEntry[]): SitemapEntry[] {
  return pages.filter(isIndexed).map((page) => {
    if (config.locales.length < 2) return { route: page.route };
    const versions = translatedVersions({ config, pages }, page.key);
    const original = versions.find((version) => version.locale === config.defaultLocale);
    return {
      route: page.route,
      alternates: [
        ...versions.map((version) => ({ hreflang: version.locale, href: absoluteUrl(config, version.route) })),
        ...(original ? [{ hreflang: 'x-default', href: absoluteUrl(config, original.route) }] : []),
      ],
    };
  });
}

/** Output path of a locale's `llms.txt`: `llms.txt`, `fr/llms.txt`. */
export function llmsFile(config: Pick<ResolvedConfig, 'locales' | 'defaultLocale'>, locale: Locale): string {
  return `${localePrefix(config, locale)}llms.txt`;
}

/**
 * `llms.txt` (llmstxt.org) of a locale: the site title, its tagline, one link per page translated into it with its
 * description, then the other languages' `llms.txt`.
 */
export function llmsTxt(config: ResolvedConfig, pages: PageEntry[], locale: Locale = config.defaultLocale): string {
  const origin = config.siteUrl.replace(/\/+$/, '');
  const translation = locale === config.defaultLocale ? {} : (config.translations[locale] ?? {});
  const line = (page: PageEntry) =>
    `- [${page.title}](${origin}${withBase(config.base, page.route)})${page.description ? `: ${page.description}` : ''}`;
  const listed = pages.filter((page) => page.locale === locale && isIndexed(page) && page.kind !== 'home');
  const docs = listed.filter((page) => page.kind !== 'changelog').map(line);
  const optional = listed.filter((page) => page.kind === 'changelog').map(line);
  const others = config.locales
    .filter((other) => other !== locale)
    .map((other) => `- [${other}](${origin}${withBase(config.base, llmsFile(config, other))})`);
  return [
    `# ${translation.title ?? config.title}`,
    '',
    `> ${translation.tagline ?? config.tagline}`,
    '',
    `Source: ${config.repoUrl}`,
    '',
    '## Docs',
    '',
    ...docs,
    ...(others.length > 0 ? ['', '## Languages', '', ...others] : []),
    // llmstxt.org: the `Optional` section, last, holds what a short context can skip.
    ...(optional.length > 0 ? ['', '## Optional', '', ...optional] : []),
    '',
  ].join('\n');
}

/** Output path of a locale's search index: `search-index.json`, `fr/search-index.json`. */
export function searchIndexFile(config: Pick<ResolvedConfig, 'locales' | 'defaultLocale'>, locale: Locale): string {
  return `${localePrefix(config, locale)}search-index.json`;
}
