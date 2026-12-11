import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { remarkLinks } from './links.ts';
import { render } from './test-utils.tsx';

const repo = mkdtempSync(join(tmpdir(), 'nothing-docs-links-'));
mkdirSync(join(repo, 'docs', 'guide'), { recursive: true });
mkdirSync(join(repo, 'src'), { recursive: true });
writeFileSync(join(repo, 'src', 'thing.ts'), '');
writeFileSync(join(repo, 'docs', 'diagram.svg'), '');

const routesByFile = new Map([
  [join(repo, 'docs', 'page.mdx'), '/page/'],
  [join(repo, 'docs', 'other.mdx'), '/other/'],
  [join(repo, 'docs', 'guide', 'index.md'), '/guide/'],
]);
const options = {
  routesByFile,
  repoRoot: repo,
  repoUrl: 'https://github.com/getnothing/docs',
  branch: 'main',
  base: '/docs/',
  contentDir: join(repo, 'docs'),
};

async function href(link: string): Promise<string | undefined> {
  const { html } = await render(`[x](${link})`, {
    path: join(repo, 'docs', 'page.mdx'),
    remarkPlugins: [[remarkLinks, options]],
  });
  return /href="([^"]*)"/.exec(html)?.[1];
}

describe('remarkLinks', () => {
  test('rewrites links to pages under the base', async () => {
    expect(await href('./other.mdx')).toBe('/docs/other/');
    expect(await href('other.mdx')).toBe('/docs/other/');
  });

  test('keeps the hash', async () => {
    expect(await href('./guide/index.md#setup')).toBe('/docs/guide/#setup');
  });

  test('points repository files to GitHub', async () => {
    expect(await href('../src/thing.ts')).toBe('https://github.com/getnothing/docs/blob/main/src/thing.ts');
    expect(await href('./diagram.svg')).toBe('https://github.com/getnothing/docs/blob/main/docs/diagram.svg');
  });

  test('leaves a link to a missing file for the build check', async () => {
    expect(await href('./nope.mdx')).toBe('./nope.mdx');
  });

  test('leaves external and hash links unchanged', async () => {
    expect(await href('https://example.com')).toBe('https://example.com');
    expect(await href('#usage')).toBe('#usage');
  });

  test('puts root-relative links under the base, like the config does', async () => {
    expect(await href('/other/')).toBe('/docs/other/');
    expect(await href('/other/#a')).toBe('/docs/other/#a');
  });

  test('resolves root-relative links to source files from the content folder', async () => {
    expect(await href('/guide/index.md#setup')).toBe('/docs/guide/#setup');
  });

  test('leaves links outside the repository unchanged', async () => {
    expect(await href('../../outside.md')).toBe('../../outside.md');
  });
});

describe('remarkLinks with locales', () => {
  const localized = {
    ...options,
    routesByFile: new Map([
      [join(repo, 'docs', 'page.mdx'), '/page/'],
      [join(repo, 'docs', 'other.mdx'), '/other/'],
      [join(repo, 'docs', 'fr', 'page.mdx'), '/fr/page/'],
    ]),
    locales: { locales: ['en', 'fr', 'es'] as const, defaultLocale: 'en' as const },
  };

  async function hrefFrom(file: string, link: string): Promise<string | undefined> {
    const { html } = await render(`[x](${link})`, {
      path: join(repo, 'docs', file),
      remarkPlugins: [[remarkLinks, localized]],
    });
    return /href="([^"]*)"/.exec(html)?.[1];
  }

  test("a translation's links lead to pages in its locale, translated or not", async () => {
    expect(await hrefFrom('fr/page.mdx', './other.mdx')).toBe('/docs/fr/other/');
    expect(await hrefFrom('fr/page.mdx', '../other.mdx#usage')).toBe('/docs/fr/other/#usage');
    expect(await hrefFrom('fr/page.mdx', './page.mdx')).toBe('/docs/fr/page/');
    expect(await hrefFrom('fr/page.mdx', '/other.mdx')).toBe('/docs/fr/other/');
  });

  test('routes written as such are localized too, unless they name a locale', async () => {
    expect(await hrefFrom('fr/page.mdx', '/other/')).toBe('/docs/fr/other/');
    expect(await hrefFrom('fr/page.mdx', '/fr/page/')).toBe('/docs/fr/page/');
    expect(await hrefFrom('fr/page.mdx', '/elsewhere/')).toBe('/docs/elsewhere/');
  });

  test('default-locale pages keep their links', async () => {
    expect(await hrefFrom('page.mdx', './other.mdx')).toBe('/docs/other/');
    expect(await hrefFrom('page.mdx', '/other/')).toBe('/docs/other/');
  });
});
