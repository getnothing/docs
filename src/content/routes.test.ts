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
