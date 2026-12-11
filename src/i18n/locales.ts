// Pure: imported by the browser bundle (switcher, head links) and by the build, so no Node APIs here.

/** The languages the shell has a dictionary for. A site picks some of them with `locales`. */
export const LOCALES = ['en', 'fr', 'es'] as const;

export type Locale = (typeof LOCALES)[number];

export interface LocaleInfo {
  /** The language's own name, as the switcher shows it. */
  name: string;
  /** Short code shown in the header. */
  short: string;
  /** BCP 47 tag for `Intl` (dates, numbers, plurals). */
  intl: string;
  /** Open Graph `og:locale` value. */
  og: string;
}

export const LOCALE_INFO: Readonly<Record<Locale, LocaleInfo>> = {
  en: { name: 'English', short: 'EN', intl: 'en-US', og: 'en_US' },
  fr: { name: 'Français', short: 'FR', intl: 'fr-FR', og: 'fr_FR' },
  es: { name: 'Español', short: 'ES', intl: 'es-ES', og: 'es_ES' },
};

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((locale) => locale === value);
}

/** The locales of a site and the one served without a prefix. */
export interface LocaleSetup {
  locales: readonly Locale[];
  defaultLocale: Locale;
}

/** The URL prefix of a locale's pages: `''` for the default one, `'fr/'` for French. */
export function localePrefix(setup: LocaleSetup, locale: Locale): string {
  return locale === setup.defaultLocale ? '' : `${locale}/`;
}

/** The route of the page `key` (a route of the default locale, e.g. `/guides/setup/`) in `locale`. */
export function localeRoute(setup: LocaleSetup, key: string, locale: Locale): string {
  return `/${localePrefix(setup, locale)}${key.slice(1)}`;
}

/** Splits a route into its locale and its key: `/fr/guides/` → `fr`, `/guides/`. Unprefixed routes are the default's. */
export function splitRoute(setup: LocaleSetup, route: string): { locale: Locale; key: string } {
  const first = route.split('/')[1];
  const locale = setup.locales.find((candidate) => candidate !== setup.defaultLocale && candidate === first);
  if (locale === undefined) return { locale: setup.defaultLocale, key: route };
  // `/fr` is the locale's home, like `/fr/`.
  return { locale, key: route.slice(locale.length + 1) || '/' };
}
