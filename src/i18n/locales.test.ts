import { isLocale, localePrefix, localeRoute, splitRoute } from './locales.ts';

const setup = { locales: ['en', 'fr', 'es'] as const, defaultLocale: 'en' as const };

describe('locale routes', () => {
  test('the default locale has no prefix, the others their code', () => {
    expect(localePrefix(setup, 'en')).toBe('');
    expect(localePrefix(setup, 'fr')).toBe('fr/');
    expect(localeRoute(setup, '/', 'en')).toBe('/');
    expect(localeRoute(setup, '/', 'fr')).toBe('/fr/');
    expect(localeRoute(setup, '/guides/setup/', 'es')).toBe('/es/guides/setup/');
  });

  test('splitRoute finds the locale and the key', () => {
    expect(splitRoute(setup, '/fr/')).toEqual({ locale: 'fr', key: '/' });
    expect(splitRoute(setup, '/es/guides/setup/')).toEqual({ locale: 'es', key: '/guides/setup/' });
    expect(splitRoute(setup, '/guides/')).toEqual({ locale: 'en', key: '/guides/' });
    expect(splitRoute(setup, '/')).toEqual({ locale: 'en', key: '/' });
  });

  test('splitRoute takes routes without a trailing slash', () => {
    expect(splitRoute(setup, '/fr')).toEqual({ locale: 'fr', key: '/' });
    expect(splitRoute(setup, '/es/guides/setup')).toEqual({ locale: 'es', key: '/guides/setup' });
    expect(splitRoute(setup, '/french/')).toEqual({ locale: 'en', key: '/french/' });
  });

  test('only prefixes of the site count: /fr/ is a page on an English-only site', () => {
    expect(splitRoute({ locales: ['en'], defaultLocale: 'en' }, '/fr/')).toEqual({ locale: 'en', key: '/fr/' });
  });

  test('a French default locale is served at /', () => {
    const french = { locales: ['fr', 'en'] as const, defaultLocale: 'fr' as const };
    expect(localeRoute(french, '/a/', 'fr')).toBe('/a/');
    expect(localeRoute(french, '/a/', 'en')).toBe('/en/a/');
    expect(splitRoute(french, '/en/a/')).toEqual({ locale: 'en', key: '/a/' });
  });

  test('isLocale', () => {
    expect(isLocale('fr')).toBe(true);
    expect(isLocale('de')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
