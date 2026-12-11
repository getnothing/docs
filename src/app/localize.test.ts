import { localContentHref } from './localize.ts';
import { multilingualSiteData } from './test-utils.tsx';

describe('localContentHref', () => {
  const site = multilingualSiteData();
  const base = site.config.base.replace(/\/?$/, '/');

  test("sends a link to a default-locale page to its version in the page's locale", () => {
    const local = localContentHref(site, 'es');
    expect(local(`${base}getting-started/`)).toBe(`${base}es/getting-started/`);
    expect(local(`${base}getting-started/#install`)).toBe(`${base}es/getting-started/#install`);
    expect(local(`${base}getting-started/?tab=pnpm`)).toBe(`${base}es/getting-started/?tab=pnpm`);
    expect(local(`${base}getting-started/?tab=pnpm#install`)).toBe(`${base}es/getting-started/?tab=pnpm#install`);
    expect(local(base)).toBe(`${base}es/`);
  });

  test('leaves external links, anchors, unknown routes and other locales alone', () => {
    const local = localContentHref(site, 'es');
    for (const href of [
      'https://example.com/getting-started/',
      '#install',
      'mailto:a@b.c',
      `${base}no-such-page/`,
      `${base}fr/getting-started/`,
      '/elsewhere/getting-started/',
    ]) {
      expect(local(href)).toBe(href);
    }
  });

  test('changes nothing in the default locale', () => {
    expect(localContentHref(site, 'en')(`${base}getting-started/`)).toBe(`${base}getting-started/`);
  });
});
