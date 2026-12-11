import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { ConfigError, resolveConfig } from '../config/resolve.ts';
import type { DocsConfig, GeneratedPage } from '../config/types.ts';
import { collectPages, fileToRoute } from './routes.ts';

describe('fileToRoute', () => {
  test.each([
    ['getting-started.mdx', '/getting-started/'],
    ['index.mdx', '/'],
    ['components/index.md', '/components/'],
    ['components/dialog.mdx', '/components/dialog/'],
    ['Guides/Setup.MD', '/guides/setup/'],
    ['guides/first steps.md', '/guides/first-steps/'],
  ])('%s → %s', (file, route) => {
    expect(fileToRoute(file)).toBe(route);
  });
});

function site(files: Record<string, string>, extra: Partial<DocsConfig> = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'nothing-docs-')));
  mkdirSync(join(root, 'docs'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  const config: DocsConfig = { project: 'docs', title: 'Site', tagline: 'T', repo: 'getnothing/docs', ...extra };
  return { root, resolved: resolveConfig(root, config, {}) };
}

async function pages(files: Record<string, string>, extra: Partial<DocsConfig> = {}) {
  const { resolved } = site(files, extra);
  return collectPages(await resolved);
}

describe('collectPages', () => {
  test('lists content pages, the home and the 404', async () => {
    const result = await pages({ 'docs/getting-started.mdx': '# Getting started\n' });
    expect(result.map((page) => [page.route, page.kind])).toEqual(
      expect.arrayContaining([
        ['/', 'home'],
        ['/getting-started/', 'content'],
        ['/404/', 'not-found'],
      ]),
    );
  });

  test('skips files and folders starting with _ or .', async () => {
    const result = await pages({
      'docs/_partial.mdx': 'x',
      'docs/_components/thing.mdx': 'x',
      'docs/.hidden.md': 'x',
      'docs/notes.txt': 'x',
      'docs/a.md': '# A',
    });
    expect(result.filter((page) => page.kind === 'content').map((page) => page.route)).toEqual(['/a/']);
  });

  test('rejects two files on one route, naming both', async () => {
    const error = await pages({ 'docs/foo.mdx': '# Foo', 'docs/foo/index.mdx': '# Foo' }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ConfigError);
    expect(String(error)).toMatch(/foo\.mdx/);
    expect(String(error)).toMatch(/foo\/index\.mdx/);
  });

  test('rejects a generated page on an existing route, naming the route', async () => {
    const generated: GeneratedPage = { route: '/a/', title: 'A', module: 'x.tsx' };
    await expect(pages({ 'docs/a.md': '# A' }, { pages: () => [generated] })).rejects.toThrow(/\/a\//);
  });

  test('rejects an index page when the home comes from config', async () => {
    await expect(pages({ 'docs/index.mdx': '# Home' })).rejects.toThrow(/index\.mdx/);
  });

  test('uses the content index as home when home is false', async () => {
    const result = await pages({ 'docs/index.mdx': '# Home' }, { home: false });
    expect(result.find((page) => page.route === '/')?.kind).toBe('content');
  });

  test('adds the changelog', async () => {
    const result = await pages({ 'CHANGELOG.md': '# Changelog\n' }, { changelog: './CHANGELOG.md' });
    const changelog = result.find((page) => page.route === '/changelog/');
    expect(changelog).toMatchObject({ kind: 'changelog', title: 'Changelog' });
  });

  test('takes the title from frontmatter, then the first heading, then the file name', async () => {
    const result = await pages({
      'docs/a.md': '---\ntitle: From frontmatter\n---\n# Heading\n',
      'docs/b.md': 'Intro\n\n# From heading\n',
      'docs/first-steps.md': 'No heading.\n',
    });
    const title = (route: string) => result.find((page) => page.route === route)?.title;
    expect(title('/a/')).toBe('From frontmatter');
    expect(title('/b/')).toBe('From heading');
    expect(title('/first-steps/')).toBe('First steps');
  });

  test('keeps hidden pages out of the sidebar but routable', async () => {
    const result = await pages({ 'docs/secret.md': '---\nhidden: true\n---\n# Secret\n' });
    expect(result.find((page) => page.route === '/secret/')?.sidebar).toBeNull();
  });

  test('builds edit links from the repository and branch', async () => {
    const generated: GeneratedPage = { route: '/gen/', title: 'Gen', module: 'gen.tsx' };
    const result = await pages({ 'docs/a.md': '# A' }, { pages: () => [generated], editBranch: 'trunk' });
    expect(result.find((page) => page.route === '/a/')?.editUrl).toBe(
      'https://github.com/getnothing/docs/edit/trunk/docs/a.md',
    );
    expect(result.find((page) => page.route === '/gen/')?.editUrl).toBeNull();
  });

  test('passes the root to generated pages and defaults their sidebar entry', async () => {
    const { root, resolved } = site({});
    let seen = '';
    const config = await resolved;
    config.pages = (context) => {
      seen = context.root;
      return [{ route: '/components/dialog/', title: 'Dialog', module: 'p.tsx', sidebar: { group: 'Components' } }];
    };
    const result = await collectPages(config);
    expect(seen).toBe(root);
    expect(result.find((page) => page.route === '/components/dialog/')?.sidebar).toEqual({
      group: 'Components',
      order: Number.MAX_SAFE_INTEGER,
      label: 'Dialog',
    });
  });

  test('rejects invalid frontmatter, naming the file', async () => {
    await expect(pages({ 'docs/bad.md': '---\ntitle: [unclosed\n---\n' })).rejects.toThrow(/bad\.md/);
  });

  test('a home-only site has the home and the 404 only', async () => {
    const result = await pages({}, { contentDir: false });
    expect(result.map((page) => page.route).sort()).toEqual(['/', '/404/']);
  });
});

describe('collectPages with locales', () => {
  const i18n: Partial<DocsConfig> = { locales: ['en', 'fr', 'es'] };

  test('every page exists in every locale: translated, or shown untranslated', async () => {
    const result = await pages(
      {
        'docs/getting-started.mdx': '# Getting started\n',
        'docs/guides/setup.md': '# Setup\n',
        'docs/fr/getting-started.mdx': '# Bien démarrer\n',
      },
      i18n,
    );
    const summary = (route: string) => {
      const page = result.find((entry) => entry.route === route);
      return page && [page.locale, page.key, page.translated, page.title];
    };
    expect(summary('/getting-started/')).toEqual(['en', '/getting-started/', true, 'Getting started']);
    expect(summary('/fr/getting-started/')).toEqual(['fr', '/getting-started/', true, 'Bien démarrer']);
    expect(summary('/es/getting-started/')).toEqual(['es', '/getting-started/', false, 'Getting started']);
    expect(summary('/fr/guides/setup/')).toEqual(['fr', '/guides/setup/', false, 'Setup']);
    expect(summary('/fr/404/')).toEqual(['fr', '/404/', true, 'Page introuvable']);
    expect(summary('/es/404/')).toEqual(['es', '/404/', true, 'Página no encontrada']);
    // The French folder is not a group of English pages.
    expect(result.some((page) => page.route.startsWith('/fr/fr/'))).toBe(false);
    expect(result.filter((page) => page.locale === 'en').some((page) => page.route.startsWith('/fr/'))).toBe(false);
  });

  test('an untranslated page shows the original file; a translation its own', async () => {
    const result = await pages(
      { 'docs/a.md': '# A\n', 'docs/fr/a.md': '# A en français\n', 'docs/b.md': '# B\n' },
      i18n,
    );
    const file = (route: string) => result.find((page) => page.route === route)?.file?.split('/docs/')[1];
    expect(file('/fr/a/')).toBe('fr/a.md');
    expect(file('/fr/b/')).toBe('b.md');
    expect(file('/es/a/')).toBe('a.md');
  });

  test('the home is translated once translations has an entry for the locale', async () => {
    const result = await pages(
      { 'docs/a.md': '# A\n' },
      { ...i18n, translations: { fr: { title: 'Le site', tagline: 'Le slogan' } } },
    );
    const home = (route: string) => result.find((page) => page.route === route);
    expect(home('/fr/')).toMatchObject({ kind: 'home', translated: true, title: 'Le site' });
    expect(home('/es/')).toMatchObject({ kind: 'home', translated: false, title: 'Site' });
  });

  test('the changelog and generated pages are shown untranslated, the changelog under a localized title', async () => {
    const result = await pages(
      { 'docs/a.md': '# A\n', 'CHANGELOG.md': '# Changelog\n' },
      {
        ...i18n,
        changelog: 'CHANGELOG.md',
        pages: () => [{ route: '/api/', title: 'API', module: 'src/api.tsx' }],
      },
    );
    expect(result.find((page) => page.route === '/fr/changelog/')).toMatchObject({
      translated: false,
      title: 'Journal des modifications',
    });
    expect(result.find((page) => page.route === '/es/api/')).toMatchObject({ kind: 'generated', translated: false });
  });

  test('a generated page with a locale is the translation of the same route', async () => {
    let seen: unknown;
    const result = await pages(
      {},
      {
        ...i18n,
        pages: ({ locales, defaultLocale }) => {
          seen = { locales, defaultLocale };
          return [
            {
              route: '/api/',
              title: 'API',
              module: 'src/api.tsx',
              sidebar: { group: 'Reference' },
              editPath: 'api.ts',
            },
            {
              route: '/api/',
              locale: 'fr',
              title: 'API',
              description: 'La référence.',
              module: 'src/api.tsx',
              props: { language: 'fr' },
              sidebar: { group: 'Référence' },
              editPath: 'api.fr.ts',
            },
          ];
        },
      },
    );
    expect(seen).toEqual({ locales: ['en', 'fr', 'es'], defaultLocale: 'en' });
    const fr = result.find((page) => page.route === '/fr/api/');
    expect(fr).toMatchObject({ key: '/api/', locale: 'fr', translated: true, description: 'La référence.' });
    expect(fr?.sidebar?.group).toBe('Référence');
    expect(fr?.generated?.props).toEqual({ language: 'fr' });
    expect(fr?.editUrl).toMatch(/\/api\.fr\.ts$/);
    expect(result.find((page) => page.route === '/es/api/')).toMatchObject({ translated: false, locale: 'es' });
    expect(result.filter((page) => page.key === '/api/')).toHaveLength(3);
  });

  test('a generated page in a locale with no default page, or outside locales, fails', async () => {
    const stray = { route: '/api/', locale: 'fr' as const, title: 'API', module: 'src/api.tsx' };
    await expect(pages({}, { ...i18n, pages: () => [stray] })).rejects.toThrow(/\/api\/ in fr translates no page/);
    await expect(
      pages({}, { locales: ['en', 'es'], pages: () => [{ ...stray, locale: 'en' }, stray] }),
    ).rejects.toThrow(/is in fr, which is not in locales/);
  });

  test('a translation of no page fails', async () => {
    await expect(pages({ 'docs/a.md': '# A\n', 'docs/fr/b.md': '# B\n' }, i18n)).rejects.toThrow(
      /docs\/fr\/b\.md translates no page: en has nothing on \/b\//,
    );
  });

  test('a single-locale site keeps a fr folder as content', async () => {
    const result = await pages({ 'docs/fr/a.md': '# A\n' });
    expect(result.find((page) => page.route === '/fr/a/')).toMatchObject({ locale: 'en', translated: true });
  });
});
