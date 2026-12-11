import type { HomeAction, NavLink } from '../config/types.ts';
import { localeRoute, splitRoute, type Locale } from '../i18n/locales.ts';
import { normalizeBase, withBase } from '../url.ts';
import type { SiteData } from './site-data.ts';

/** Splits `href` before its query or hash: `/a/?b#c` → `/a/`, `?b#c`. */
function splitHref(href: string): [path: string, rest: string] {
  const cut = href.search(/[?#]/);
  return cut === -1 ? [href, ''] : [href.slice(0, cut), href.slice(cut)];
}

/** The keys of the pages that exist in `locale`, translated or not. */
function keysIn(site: SiteData, locale: Locale): Set<string> {
  return new Set(site.pages.filter((page) => page.locale === locale).map((page) => page.key));
}

/**
 * The site as a page of `locale` sees it: the config's text in that language (`translations`), links to pages sent to
 * their version in it, and its sidebar.
 */
export function localize(site: SiteData, locale: Locale): SiteData {
  const { config } = site;
  if (locale === config.defaultLocale) return site;
  const translation = config.translations[locale] ?? {};
  const keys = keysIn(site, locale);
  const local = (href: string) => {
    const [path, rest] = splitHref(href);
    return keys.has(path) ? localeRoute(config, path, locale) + rest : href;
  };
  const link = <T extends NavLink | HomeAction>(entry: T): T => ({ ...entry, href: local(entry.href) });
  const home = config.home && {
    ...config.home,
    ...translation.home,
    actions: (translation.home?.actions ?? config.home.actions)?.map(link),
  };
  return {
    ...site,
    config: {
      ...config,
      title: translation.title ?? config.title,
      tagline: translation.tagline ?? config.tagline,
      nav: (translation.nav ?? config.nav).map(link),
      home,
    },
    sidebar: site.sidebars[locale] ?? [],
  };
}

/**
 * Sends the links of content compiled for the default locale (hrefs with the base, as the Markdown links plugin writes
 * them) to the page's version in `locale`. A page shown untranslated renders the original's module, whose links lead
 * to the default locale's routes: without this, a reader following one would land in the other language's site.
 * External links, anchors and routes that are not default-locale pages are left alone.
 */
export function localContentHref(site: SiteData, locale: Locale): (href: string) => string {
  const { config } = site;
  if (locale === config.defaultLocale) return (href) => href;
  const base = normalizeBase(config.base);
  const keys = keysIn(site, locale);
  return (href) => {
    if (!href.startsWith(base)) return href;
    const [path, rest] = splitHref(href);
    const route = `/${path.slice(base.length)}`;
    if (!keys.has(route) || splitRoute(config, route).locale !== config.defaultLocale) return href;
    return withBase(base, localeRoute(config, route, locale)) + rest;
  };
}
