import { createContext, useContext, type ReactNode } from 'react';

import { LOCALE_INFO, type Locale } from './locales.ts';
import { MESSAGES, type Messages } from './messages.ts';

export interface I18n {
  locale: Locale;
  messages: Messages;
  /** Formats dates and numbers for the locale. */
  formatDate: (date: Date) => string;
  formatNumber: (value: number) => string;
}

export function i18nFor(locale: Locale): I18n {
  const tag = LOCALE_INFO[locale].intl;
  const date = new Intl.DateTimeFormat(tag, { dateStyle: 'medium', timeZone: 'UTC' });
  const number = new Intl.NumberFormat(tag);
  return {
    locale,
    messages: MESSAGES[locale],
    formatDate: (value) => date.format(value),
    formatNumber: (value) => number.format(value),
  };
}

const cache = new Map<Locale, I18n>();
const cached = (locale: Locale): I18n => {
  let i18n = cache.get(locale);
  if (!i18n) cache.set(locale, (i18n = i18nFor(locale)));
  return i18n;
};
const I18nContext = createContext<I18n>(cached('en'));

/** The page's language for every part of the shell below it; components outside one read English. */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <I18nContext.Provider value={cached(locale)}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  return useContext(I18nContext);
}
