import type { HomeAction, NavLink } from '../config/types.ts';
import { localeRoute, type Locale } from '../i18n/locales.ts';
import type { SiteData } from './site-data.ts';

/**
 * The site as a page of `locale` sees it: the config's text in that language (`translations`), links to pages sent to
 * their version in it, and its sidebar.
 */
export function localize(site: SiteData, locale: Locale): SiteData {
  const { config } = site;
  if (locale === config.defaultLocale) return site;
  const translation = config.translations[locale] ?? {};
  const keys = new Set(site.pages.filter((page) => page.locale === locale).map((page) => page.key));
  const local = (href: string) => {
    const [path = '', rest = ''] = href.split(/(?=[?#])/, 2);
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
