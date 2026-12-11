import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { resolveConfig } from '../config/resolve.ts';
import type { DocsConfig } from '../config/types.ts';
import { collectPages } from '../content/routes.ts';
import {
  llmsFile,
  llmsTxt,
  robotsTxt,
  routeFile,
  searchIndexFile,
  sitemap,
  sitemapEntries,
  webManifest,
} from './files.ts';

async function site(files: Record<string, string>, extra: Partial<DocsConfig> = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'nothing-docs-files-')));
  mkdirSync(join(root, 'docs'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  const config = await resolveConfig(
    root,
    {
      project: 'docs',
      title: 'Site',
      tagline: 'Tagline.',
      repo: 'getnothing/docs',
      siteUrl: 'https://docs.getnothing.dev',
      ...extra,
    },
    {},
  );
  return { config, pages: await collectPages(config) };
}

const multilingual = () =>
  site(
    {
      'docs/a.md': '---\ndescription: About A.\n---\n# A\n',
      'docs/b.md': '# B\n',
      'docs/fr/a.md': '---\ndescription: À propos de A.\n---\n# A en français\n',
    },
    { locales: ['en', 'fr', 'es'], translations: { fr: { tagline: 'Le slogan.' } } },
  );

describe('routeFile', () => {
  test.each([
    ['/', 'index.html'],
    ['/a/b/', 'a/b/index.html'],
    ['/404/', '404.html'],
    ['/fr/404/', 'fr/404.html'],
    ['/fr/', 'fr/index.html'],
    ['/guides/404/', 'guides/404/index.html'],
  ])('%s → %s', (route, file) => {
    expect(routeFile(route)).toBe(file);
  });
});

describe('sitemap', () => {
  test('a single-language site: plain entries, no xhtml namespace', async () => {
    const { config, pages } = await site({ 'docs/a.md': '# A\n' });
    const xml = sitemap(config.siteUrl, config.base, sitemapEntries(config, pages));
    expect(xml).toContain('<url><loc>https://docs.getnothing.dev/a/</loc></url>');
    expect(xml).not.toContain('xhtml');
  });

  test('lists each translation with its alternates; pages shown untranslated are left out', async () => {
    const { config, pages } = await multilingual();
    const xml = sitemap(config.siteUrl, config.base, sitemapEntries(config, pages));
    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    // Homes of fr (translations.fr) are translated; es shows the English home and pages.
    expect(locs).toEqual([
      'https://docs.getnothing.dev/',
      'https://docs.getnothing.dev/a/',
      'https://docs.getnothing.dev/b/',
      'https://docs.getnothing.dev/fr/',
      'https://docs.getnothing.dev/fr/a/',
    ]);
    const entry = /<url>\s*<loc>https:\/\/docs\.getnothing\.dev\/fr\/a\/<\/loc>([\s\S]*?)<\/url>/.exec(xml)?.[1] ?? '';
    expect(entry).toContain('<xhtml:link rel="alternate" hreflang="en" href="https://docs.getnothing.dev/a/"/>');
    expect(entry).toContain('<xhtml:link rel="alternate" hreflang="fr" href="https://docs.getnothing.dev/fr/a/"/>');
    expect(entry).toContain('<xhtml:link rel="alternate" hreflang="x-default" href="https://docs.getnothing.dev/a/"/>');
    expect(entry).not.toContain('hreflang="es"');
  });
});

describe('llms.txt', () => {
  test('one per locale, each listing its translated pages and the other languages', async () => {
    const { config, pages } = await multilingual();
    expect(config.locales.map((locale) => llmsFile(config, locale))).toEqual([
      'llms.txt',
      'fr/llms.txt',
      'es/llms.txt',
    ]);
    const english = llmsTxt(config, pages);
    expect(english).toContain('- [A](https://docs.getnothing.dev/a/): About A.');
    expect(english).toContain('- [B](https://docs.getnothing.dev/b/)');
    expect(english).toContain(
      '## Languages\n\n- [fr](https://docs.getnothing.dev/fr/llms.txt)\n- [es](https://docs.getnothing.dev/es/llms.txt)',
    );
    const french = llmsTxt(config, pages, 'fr');
    expect(french).toContain('> Le slogan.');
    expect(french).toContain('- [A en français](https://docs.getnothing.dev/fr/a/): À propos de A.');
    expect(french).not.toContain('/fr/b/');
    expect(french).toContain('- [en](https://docs.getnothing.dev/llms.txt)');
  });

  test('a single-language site has no languages section', async () => {
    const { config, pages } = await site({ 'docs/a.md': '# A\n' });
    expect(llmsTxt(config, pages)).not.toContain('## Languages');
  });
});

describe('searchIndexFile', () => {
  test('one index per locale', async () => {
    const { config } = await multilingual();
    expect(config.locales.map((locale) => searchIndexFile(config, locale))).toEqual([
      'search-index.json',
      'fr/search-index.json',
      'es/search-index.json',
    ]);
  });
});

describe('sitemap dates', () => {
  test('lists absolute URLs, with the last commit date when known', () => {
    const xml = sitemap('https://ui.getnothing.dev/', '/', [
      { route: '/', updated: null },
      { route: '/a/', updated: '2026-12-01T10:00:00+01:00' },
    ]);
    expect(xml).toContain('<url><loc>https://ui.getnothing.dev/</loc></url>');
    expect(xml).toContain(
      '<url><loc>https://ui.getnothing.dev/a/</loc><lastmod>2026-12-01T10:00:00+01:00</lastmod></url>',
    );
  });
});

describe('robotsTxt', () => {
  test('allows every crawler and names the sitemap', () => {
    expect(robotsTxt('https://ui.getnothing.dev/sitemap.xml')).toBe(
      'User-agent: *\nAllow: /\n\nSitemap: https://ui.getnothing.dev/sitemap.xml\n',
    );
  });
});

describe('webManifest', () => {
  test('names the site and its icons under the base', () => {
    const manifest: unknown = JSON.parse(
      webManifest({ title: 'nothing ui', tagline: 'Components.', base: '/ui/', accent: '#2f4bd8' }, '#e9ebea'),
    );
    expect(manifest).toEqual({
      name: 'nothing ui',
      short_name: 'nothing ui',
      description: 'Components.',
      start_url: '/ui/',
      scope: '/ui/',
      display: 'browser',
      background_color: '#e9ebea',
      theme_color: '#2f4bd8',
      icons: [
        { src: '/ui/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/ui/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    });
  });
});
