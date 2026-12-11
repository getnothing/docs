// Pure: computed by the server entry for each page, from the site data alone.
import type { SiteData, SitePage } from '../app/site-data.ts';
import { withBase } from '../url.ts';
import { LOCALE_INFO, type Locale } from './locales.ts';

/** The language links of a page's `<head>`. */
export interface LocaleHead {
  lang: Locale;
  /** The page's own URL, or the default locale's for a page shown untranslated; `null` for the 404. */
  canonical: string | null;
  /** Every translated version of the page, then `x-default`; empty on a single-language site and on the 404. */
  alternates: Array<{ hreflang: string; href: string }>;
  ogLocale: string;
  ogLocaleAlternates: string[];
}

/** The versions of the page `key` that are translated, in the order of `locales` (the default locale first). */
export function translatedVersions(site: Pick<SiteData, 'config' | 'pages'>, key: string): SitePage[] {
  return site.config.locales.flatMap((locale) =>
    site.pages.filter((page) => page.key === key && page.locale === locale && page.translated),
  );
}

/** An absolute URL of the site. */
export function absoluteUrl(config: Pick<SiteData['config'], 'siteUrl' | 'base'>, route: string): string {
  return config.siteUrl.replace(/\/+$/, '') + withBase(config.base, route);
}

export function localeHead(site: Pick<SiteData, 'config' | 'pages'>, page: SitePage): LocaleHead {
  const { config } = site;
  const ogLocale = LOCALE_INFO[page.locale].og;
  if (page.kind === 'not-found') {
    return { lang: page.locale, canonical: null, alternates: [], ogLocale, ogLocaleAlternates: [] };
  }
  const versions = translatedVersions(site, page.key);
  const original = versions.find((version) => version.locale === config.defaultLocale);
  const canonical = page.translated || !original ? page.route : original.route;
  const alternates =
    config.locales.length > 1 && versions.length > 0
      ? [
          ...versions.map((version) => ({ hreflang: version.locale, href: absoluteUrl(config, version.route) })),
          ...(original ? [{ hreflang: 'x-default', href: absoluteUrl(config, original.route) }] : []),
        ]
      : [];
  // A page shown untranslated is in the default locale's language: that is its og:locale, the reader's an alternate.
  const contentLocale = page.translated ? page.locale : config.defaultLocale;
  const otherLocales = [
    ...(contentLocale === page.locale ? [] : [page.locale]),
    ...versions.map((version) => version.locale).filter((locale) => locale !== contentLocale && locale !== page.locale),
  ];
  return {
    lang: page.locale,
    canonical: absoluteUrl(config, canonical),
    alternates,
    ogLocale: LOCALE_INFO[contentLocale].og,
    ogLocaleAlternates: otherLocales.map((locale) => LOCALE_INFO[locale].og),
  };
}
