import type { SiteData, SitePage } from '../app/site-data.ts';
import { localeHead } from './head.ts';

const page = (
  route: string,
  locale: SitePage['locale'],
  key: string,
  translated = true,
  kind: SitePage['kind'] = 'content',
): SitePage => ({
  route,
  locale,
  key,
  translated,
  kind,
  title: key,
  description: null,
  editUrl: null,
  updated: null,
});

const site: Pick<SiteData, 'config' | 'pages'> = {
  // Only what the head reads.
  config: {
    siteUrl: 'https://docs.getnothing.dev',
    base: '/',
    locales: ['en', 'fr', 'es'],
    defaultLocale: 'en',
  } as SiteData['config'],
  pages: [
    page('/a/', 'en', '/a/'),
    page('/fr/a/', 'fr', '/a/'),
    page('/es/a/', 'es', '/a/', false),
    page('/404/', 'en', '/404/', true, 'not-found'),
    page('/fr/404/', 'fr', '/404/', true, 'not-found'),
  ],
};
function at(route: string, pages = site.pages): SitePage {
  const found = pages.find((entry) => entry.route === route);
  if (!found) throw new Error(`no page ${route}`);
  return found;
}

describe('localeHead', () => {
  test('a translated page: its own canonical, an alternate per translation and x-default', () => {
    expect(localeHead(site, at('/fr/a/'))).toEqual({
      lang: 'fr',
      canonical: 'https://docs.getnothing.dev/fr/a/',
      alternates: [
        { hreflang: 'en', href: 'https://docs.getnothing.dev/a/' },
        { hreflang: 'fr', href: 'https://docs.getnothing.dev/fr/a/' },
        { hreflang: 'x-default', href: 'https://docs.getnothing.dev/a/' },
      ],
      ogLocale: 'fr_FR',
      ogLocaleAlternates: ['en_US'],
    });
  });

  test('a page shown untranslated: canonical to the original, not an alternate of itself', () => {
    const head = localeHead(site, at('/es/a/'));
    expect(head.lang).toBe('es');
    expect(head.canonical).toBe('https://docs.getnothing.dev/a/');
    expect(head.alternates.map((link) => link.hreflang)).toEqual(['en', 'fr', 'x-default']);
    // og:locale is the content's language; the reader's locale is an alternate.
    expect(head.ogLocale).toBe('en_US');
    expect(head.ogLocaleAlternates).toEqual(['es_ES', 'fr_FR']);
  });

  test('the 404 has no canonical and no alternates', () => {
    expect(localeHead(site, at('/fr/404/'))).toMatchObject({ lang: 'fr', canonical: null, alternates: [] });
  });

  test('a single-language site: a canonical, no alternates', () => {
    const single = {
      config: { ...site.config, locales: ['en'] as SiteData['config']['locales'] },
      pages: [page('/a/', 'en', '/a/')],
    };
    const head = localeHead(single, at('/a/', single.pages));
    expect(head.canonical).toBe('https://docs.getnothing.dev/a/');
    expect(head.alternates).toEqual([]);
    expect(head.ogLocale).toBe('en_US');
  });

  test('URLs carry the base', () => {
    const based = { ...site, config: { ...site.config, siteUrl: 'https://getnothing.dev', base: '/docs/' } };
    expect(localeHead(based, at('/fr/a/')).canonical).toBe('https://getnothing.dev/docs/fr/a/');
  });
});
