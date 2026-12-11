'use client';

import { XIcon } from '@getnothing/icons';
import { IconButton } from '@getnothing/ui';
import { useEffect, useState } from 'react';

import { useI18n } from '../i18n/context.tsx';
import { isLocale, LOCALE_INFO, localeRoute, type Locale } from '../i18n/locales.ts';
import { MESSAGES } from '../i18n/messages.ts';
import { withBase } from '../url.ts';
import { NOT_FOUND, type SiteData } from './site-data.ts';

/** The language a reader picked in the switcher: read only by the hint on the default locale's home. */
const LOCALE_KEY = 'nd-locale';

function remember(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // Storage blocked: the hint is not shown.
  }
}

function remembered(): string | null {
  try {
    return localStorage.getItem(LOCALE_KEY);
  } catch {
    return null;
  }
}

/** The URL of the page `route` in `locale`: its translation, or the page shown untranslated; from a 404, the home. */
function localeHref(site: SiteData, route: string, locale: Locale): string {
  const page = site.pages.find((entry) => entry.route === route) ?? NOT_FOUND;
  const target =
    page.kind === 'not-found'
      ? undefined
      : site.pages.find((entry) => entry.key === page.key && entry.locale === locale);
  return withBase(site.config.base, target?.route ?? localeRoute(site.config, '/', locale));
}

/**
 * The site's languages as a list of links to the current page in each; the current one is marked. Never redirects:
 * the reader stays on the URL they asked for, and the choice is only remembered for the home's hint.
 */
export function LocaleSwitcher({ site, route, className }: { site: SiteData; route: string; className?: string }) {
  const { locale: current, messages } = useI18n();
  const { locales } = site.config;
  if (locales.length < 2) return null;
  return (
    <nav className={['nd-locales', className].filter(Boolean).join(' ')} aria-label={messages.header.language}>
      <ul>
        {locales.map((locale) => (
          <li key={locale}>
            <a
              href={localeHref(site, route, locale)}
              lang={locale}
              hrefLang={locale}
              aria-current={locale === current ? 'page' : undefined}
              onClick={() => remember(locale)}
            >
              {LOCALE_INFO[locale].short}
              <span className="nd-visually-hidden"> {LOCALE_INFO[locale].name}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * On the default locale's home, for a reader who picked another language in the switcher before: a link to the home
 * in that language, written in it. Shown after hydration only; dismissing it forgets the choice.
 */
export function LandingHint({ site }: { site: SiteData }) {
  const { locale: current } = useI18n();
  const [locale, setLocale] = useState<Locale | null>(null);

  useEffect(() => {
    const value = remembered();
    if (isLocale(value) && value !== current && site.config.locales.includes(value)) setLocale(value);
  }, [current, site.config.locales]);

  if (locale === null) return null;
  const messages = MESSAGES[locale];
  return (
    <aside className="nd-landing-hint" lang={locale} aria-label={messages.header.language}>
      <p>
        {messages.notices.landingHint}{' '}
        <a href={localeHref(site, '/', locale)} hrefLang={locale}>
          {messages.notices.landingLink}
        </a>
      </p>
      <IconButton
        variant="ghost"
        size="sm"
        aria-label={messages.notices.dismiss}
        onClick={() => {
          remember(current);
          setLocale(null);
        }}
      >
        <XIcon />
      </IconButton>
    </aside>
  );
}
