import type { Element, ElementContent, Root } from 'hast';
import { fromHtml } from 'hast-util-from-html';

import type { Locale, ResolvedConfig } from '../config/types.ts';
import type { PageEntry } from '../content/routes.ts';
import { absoluteUrl, type LocaleHead } from '../i18n/head.ts';
import { localeRoute } from '../i18n/locales.ts';
import { MESSAGES } from '../i18n/messages.ts';
import { PROJECTS } from '../projects.ts';
import { isListed } from './files.ts';

/** Google shows about 60 characters of a title and 160 of a description. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MIN = 70;
export const DESCRIPTION_MAX = 160;

/** The Open Graph image of every page: 1200 × 630, the size every link preview crops from. */
export const OG_IMAGE = { width: 1200, height: 630 } as const;

/** Every getnothing site is published by the getnothing organisation: its landing and its profiles. */
export const ORGANIZATION = {
  name: 'getnothing',
  sameAs: ['https://github.com/getnothing'],
} as const;

type JsonLd = Record<string, unknown>;

export interface PageHead {
  title: string;
  description: string | null;
  /**
   * Absolute URL of the page (`localeHead`'s: the original's for a page shown untranslated), or `null` for the 404.
   */
  canonical: string | null;
  /** The language of the page's text: its locale, or the default one for a page shown untranslated. */
  language: Locale;
  robots: string;
  /** Open Graph: `website` for the home, `article` for a documentation page. */
  type: 'website' | 'article';
  /** Title of the link preview: the page's own, without the site's name (`og:site_name` carries it). */
  socialTitle: string;
  image: { url: string; alt: string; width: number; height: number } | null;
  /** Absolute URL of the changelog's Atom feed, when the site has one. */
  feed: string | null;
  jsonLd: JsonLd | null;
}

export interface HeadInput {
  config: ResolvedConfig;
  page: PageEntry;
  /** The rendered app markup: a page without a description gets its first paragraph. */
  html: string;
  /** Sidebar groups above the page, outermost first. */
  crumbs: Array<{ label: string; route: string | null }>;
  /** Whether the site's search finds anything (the home's `SearchAction`). */
  searchable: boolean;
  /** The page's canonical URL and language alternates (`localeHead`). */
  locale: LocaleHead;
}

/**
 * The config as a page of `locale` reads it: the title, tagline and home `seo` of `translations[locale]`. A locale
 * without a translation entry shows the default home, so it keeps the default config, `seo` included.
 */
export function localConfig(config: ResolvedConfig, locale: Locale): ResolvedConfig {
  const translation = locale === config.defaultLocale ? undefined : config.translations[locale];
  if (translation === undefined) return config;
  return {
    ...config,
    title: translation.title ?? config.title,
    tagline: translation.tagline ?? config.tagline,
    seo: { ...config.seo, title: translation.seo?.title ?? null, description: translation.seo?.description ?? null },
  };
}

/** Where a page's home `seo` is set: `seo` for the default locale, `translations.<locale>.seo` for the others. */
function seoKey(config: ResolvedConfig, locale: Locale): string {
  return locale === config.defaultLocale ? 'seo' : `translations.${locale}.seo`;
}

/** Output path of a page's Open Graph image: `/` → `og/index.png`, `/guides/setup/` → `og/guides/setup.png`. */
export function ogImageFile(route: string): string {
  const path = route.replace(/^\/+|\/+$/g, '');
  return `og/${path === '' ? 'index' : path}.png`;
}

const squash = (text: string) => text.replace(/\s+/g, ' ').trim();

/** `text` cut at a word boundary to fit `max` characters, with an ellipsis when cut. */
export function clip(text: string, max: number): string {
  const clean = squash(text);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,;:.–—-]+$/, '')}…`;
}

function findContent(node: Root | Element): Element | null {
  for (const child of node.children) {
    if (child.type !== 'element') continue;
    if (child.properties.dataNdContent !== undefined) return child;
    const found = findContent(child);
    if (found) return found;
  }
  return null;
}

function text(nodes: ElementContent[]): string {
  return nodes
    .map((node) => {
      if (node.type === 'text') return node.value;
      return node.type === 'element' ? text(node.children) : '';
    })
    .join('');
}

/** The text of the first paragraph of the page's content (`[data-nd-content]`), the lead excepted. */
export function firstParagraph(html: string): string | null {
  const content = findContent(fromHtml(html, { fragment: true }));
  if (!content) return null;
  const visit = (nodes: ElementContent[]): string | null => {
    for (const node of nodes) {
      if (node.type !== 'element') continue;
      const classes = node.properties.className;
      const lead = Array.isArray(classes) && classes.includes('nd-lead');
      if (node.tagName === 'p' && !lead) {
        const value = squash(text(node.children));
        if (value !== '') return value;
      }
      if (!['pre', 'nav', 'aside', 'figure', 'table', 'script', 'style'].includes(node.tagName)) {
        const found = visit(node.children);
        if (found) return found;
      }
    }
    return null;
  };
  return visit(content.children);
}

function homeTitle(config: ResolvedConfig, page: PageEntry, warn: (message: string) => void): string {
  if (config.seo.title !== null) return config.seo.title;
  const full = `${config.title} — ${config.tagline.replace(/\.$/, '')}`;
  if (full.length <= TITLE_MAX) return full;
  warn(
    `${page.route}: "${full}" is longer than ${TITLE_MAX} characters, so the title is "${config.title}" alone. ` +
      `Set ${seoKey(config, page.locale)}.title in docs.config.ts, e.g. "${config.title} — <short claim>".`,
  );
  return config.title;
}

function pageTitle(config: ResolvedConfig, page: PageEntry): string {
  if (page.frontmatter.seo?.title) return page.frontmatter.seo.title;
  const full = `${page.title} · ${config.title}`;
  return full.length <= TITLE_MAX ? full : page.title;
}

/** The organisation that publishes every site, inlined where a page names its publisher. */
function organization(config: ResolvedConfig): JsonLd {
  const landing =
    config.project === 'website'
      ? absoluteUrl(config, '/')
      : (PROJECTS.find((project) => project.id === 'website')?.site ?? null);
  return {
    '@type': 'Organization',
    ...(landing ? { '@id': `${landing}#organization`, url: landing } : {}),
    name: ORGANIZATION.name,
    sameAs: [...ORGANIZATION.sameAs],
    ...(config.project === 'website' && landing
      ? { logo: { '@type': 'ImageObject', url: absoluteUrl(config, '/icon-512.png'), width: 512, height: 512 } }
      : {}),
  };
}

/** The absolute URL of the home in `language`. */
function homeUrl(config: ResolvedConfig, language: Locale): string {
  return absoluteUrl(config, localeRoute(config, '/', language));
}

function homeGraph(config: ResolvedConfig, head: PageHead, searchable: boolean): JsonLd[] {
  const url = homeUrl(config, head.language);
  const publisher = organization(config);
  const website: JsonLd = {
    '@type': 'WebSite',
    '@id': `${url}#website`,
    name: config.title,
    url,
    ...(head.description ? { description: head.description } : {}),
    inLanguage: head.language,
    publisher,
    ...(searchable
      ? {
          potentialAction: {
            '@type': 'SearchAction',
            target: { '@type': 'EntryPoint', urlTemplate: `${url}?q={search_term_string}` },
            'query-input': 'required name=search_term_string',
          },
        }
      : {}),
  };
  // The org landing describes the organisation once; its WebSite points at it.
  if (config.project === 'website' && typeof publisher['@id'] === 'string') {
    return [{ ...website, publisher: { '@id': publisher['@id'] } }, publisher];
  }
  const code: JsonLd = {
    '@type': 'SoftwareSourceCode',
    name: config.title,
    ...(head.description ? { description: head.description } : {}),
    url,
    inLanguage: head.language,
    codeRepository: config.repoUrl,
    programmingLanguage: 'TypeScript',
    license: 'https://opensource.org/licenses/MIT',
    ...(config.version ? { version: config.version } : {}),
    ...(head.image ? { image: head.image.url } : {}),
    author: publisher,
  };
  return [website, code];
}

function pageGraph(config: ResolvedConfig, page: PageEntry, head: PageHead, crumbs: HeadInput['crumbs']): JsonLd[] {
  const home = homeUrl(config, head.language);
  const trail = [
    { name: config.title, item: home },
    ...crumbs.flatMap((crumb) => (crumb.route ? [{ name: crumb.label, item: absoluteUrl(config, crumb.route) }] : [])),
    { name: page.title, item: head.canonical ?? home },
  ];
  const publisher = organization(config);
  return [
    {
      '@type': 'BreadcrumbList',
      itemListElement: trail.map((entry, index) => ({ '@type': 'ListItem', position: index + 1, ...entry })),
    },
    {
      '@type': 'TechArticle',
      headline: clip(page.title, 110),
      ...(head.description ? { description: head.description } : {}),
      url: head.canonical,
      mainEntityOfPage: head.canonical,
      inLanguage: head.language,
      ...(head.image ? { image: head.image.url } : {}),
      ...(page.updated ? { dateModified: page.updated } : {}),
      isPartOf: { '@type': 'WebSite', '@id': `${home}#website`, name: config.title, url: home },
      author: publisher,
      publisher,
    },
  ];
}

/** Everything a page's `<head>` says about it to search engines and link previews, and what the build should warn. */
export function pageHead({ config: siteConfig, page, html, crumbs, searchable, locale }: HeadInput): {
  head: PageHead;
  warnings: string[];
} {
  const config = localConfig(siteConfig, page.locale);
  const warnings: string[] = [];
  // A page shown untranslated repeats the original's head: the original's build warns about it.
  const warn = (message: string) => {
    if (page.translated) warnings.push(message);
  };
  const notFound = page.kind === 'not-found';
  const home = page.kind === 'home';
  const listed = isListed(page);
  const language = page.translated ? page.locale : siteConfig.defaultLocale;
  const messages = MESSAGES[language];

  let title: string;
  if (notFound) title = `${page.title} · ${config.title}`;
  else title = home ? homeTitle(config, page, warn) : pageTitle(config, page);
  if (!notFound && title.length > TITLE_MAX) {
    warn(`${page.route}: the title "${title}" is ${title.length} characters; keep it to ${TITLE_MAX} (seo.title).`);
  }

  const explicit = home
    ? (config.seo.description ?? config.tagline)
    : (page.frontmatter.seo?.description ?? page.description);
  const source = explicit ?? (notFound ? null : firstParagraph(html));
  const description = source === null ? null : clip(source, DESCRIPTION_MAX);
  if (listed) {
    if (description === null) {
      warn(
        home
          ? `${page.route}: no description; set ${seoKey(config, page.locale)}.description in docs.config.ts.`
          : `${page.route}: no description; set description (or seo.description) in its frontmatter.`,
      );
    } else if (explicit !== null && squash(explicit).length > DESCRIPTION_MAX) {
      warn(`${page.route}: the description is ${squash(explicit).length} characters, cut to ${DESCRIPTION_MAX}.`);
    } else if (description.length < DESCRIPTION_MIN) {
      warn(
        `${page.route}: the description is ${description.length} characters; aim for ${DESCRIPTION_MIN} to ${DESCRIPTION_MAX}.`,
      );
    }
  }

  const socialTitle = home ? title : (page.frontmatter.seo?.title ?? page.title);
  // The 404 shows the home's image; a page shown untranslated, its original's.
  let imageRoute = page.translated ? page.route : page.key;
  if (notFound) imageRoute = '/';
  const head: PageHead = {
    title,
    description,
    canonical: notFound ? null : locale.canonical,
    language,
    robots: listed ? 'index, follow, max-image-preview:large' : 'noindex',
    type: home ? 'website' : 'article',
    socialTitle,
    // Images are drawn for listed pages only: a hidden page has none to point at.
    image:
      config.seo.images && (listed || notFound)
        ? {
            url: absoluteUrl(config, ogImageFile(imageRoute)),
            alt:
              home || notFound ? `${config.title}: ${config.tagline}` : messages.og.pageAlt(page.title, config.title),
            ...OG_IMAGE,
          }
        : null,
    feed: config.changelog ? absoluteUrl(config, '/changelog.xml') : null,
    jsonLd: null,
  };
  if (!notFound) {
    const graph = home ? homeGraph(config, head, searchable) : pageGraph(config, page, head, crumbs);
    head.jsonLd = { '@context': 'https://schema.org', '@graph': graph };
  }
  return { head, warnings };
}

/** Warnings for descriptions shared by several listed pages: each page should say what is on it. */
export function duplicateDescriptions(heads: Array<{ route: string; description: string | null }>): string[] {
  const byText = new Map<string, string[]>();
  for (const { route, description } of heads) {
    if (description === null) continue;
    byText.set(description, [...(byText.get(description) ?? []), route]);
  }
  return [...byText.entries()]
    .filter(([, routes]) => routes.length > 1)
    .map(([text, routes]) => `the same description on ${routes.join(', ')}: "${clip(text, 60)}"`);
}

const escapeHtml = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/**
 * The page's `<head>` tags: title, description, robots, canonical, language alternates, Open Graph (with its locales),
 * Twitter card, feed, JSON-LD.
 */
export function headTags(head: PageHead, site: { name: string; feedTitle: string }, locale: LocaleHead): string[] {
  const meta = (attribute: 'name' | 'property', key: string, value: string | number) =>
    `<meta ${attribute}="${key}" content="${escapeHtml(String(value))}">`;
  const tags = [
    `<title>${escapeHtml(head.title)}</title>`,
    head.description ? meta('name', 'description', head.description) : '',
    meta('name', 'robots', head.robots),
    head.canonical ? `<link rel="canonical" href="${escapeHtml(head.canonical)}">` : '',
    ...locale.alternates.map(
      (link) => `<link rel="alternate" hreflang="${escapeHtml(link.hreflang)}" href="${escapeHtml(link.href)}">`,
    ),
    meta('property', 'og:type', head.type),
    meta('property', 'og:site_name', site.name),
    meta('property', 'og:title', head.socialTitle),
    head.description ? meta('property', 'og:description', head.description) : '',
    head.canonical ? meta('property', 'og:url', head.canonical) : '',
    meta('property', 'og:locale', locale.ogLocale),
    ...locale.ogLocaleAlternates.map((value) => meta('property', 'og:locale:alternate', value)),
    ...(head.image
      ? [
          meta('property', 'og:image', head.image.url),
          meta('property', 'og:image:type', 'image/png'),
          meta('property', 'og:image:width', head.image.width),
          meta('property', 'og:image:height', head.image.height),
          meta('property', 'og:image:alt', head.image.alt),
        ]
      : []),
    meta('name', 'twitter:card', head.image ? 'summary_large_image' : 'summary'),
    meta('name', 'twitter:title', head.socialTitle),
    head.description ? meta('name', 'twitter:description', head.description) : '',
    ...(head.image
      ? [meta('name', 'twitter:image', head.image.url), meta('name', 'twitter:image:alt', head.image.alt)]
      : []),
    head.feed
      ? `<link rel="alternate" type="application/atom+xml" title="${escapeHtml(site.feedTitle)}" href="${escapeHtml(head.feed)}">`
      : '',
    head.jsonLd
      ? `<script type="application/ld+json">${JSON.stringify(head.jsonLd).replaceAll('<', '\\u003c')}</script>`
      : '',
  ];
  return tags.filter(Boolean);
}
