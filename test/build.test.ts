import { execFile } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { promisify } from 'node:util';

import { build } from '../src/node/build.ts';

const run = promisify(execFile);
const PACKAGE = join(import.meta.dirname, '..');
const FIXTURE = join(PACKAGE, 'test', 'fixture');
const CLI = join(PACKAGE, 'src', 'cli.ts');

/** A copy of the fixture outside the repository (so outside git), resolving packages through this package. */
function copy(edit?: (root: string) => void): string {
  const root = mkdtempSync(join(tmpdir(), 'nothing-docs-fixture-'));
  cpSync(FIXTURE, root, { recursive: true, filter: (path) => !path.includes('node_modules') });
  symlinkSync(join(PACKAGE, 'node_modules'), join(root, 'node_modules'));
  writeFileSync(
    join(root, 'docs.config.ts'),
    readFileSync(join(root, 'docs.config.ts'), 'utf8').replace('../../src/index.ts', `${PACKAGE}/src/index.ts`),
  );
  edit?.(root);
  return root;
}

function editConfig(root: string, from: string, to: string) {
  const file = join(root, 'docs.config.ts');
  const source = readFileSync(file, 'utf8');
  if (!source.includes(from)) throw new Error(`fixture config has no ${from}`);
  writeFileSync(file, source.replace(from, to));
}

function files(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)));
}

const read = (dir: string, path: string) => readFileSync(join(dir, path), 'utf8');
const rootRelativeUrls = (html: string) =>
  [...html.matchAll(/\s(?:href|src)="(\/[^"]*)"/g)].map((match) => match[1] ?? '');

describe('build', () => {
  let based: string;
  let rootBase: string;

  beforeAll(async () => {
    based = (
      await build({
        root: copy(),
        out: mkdtempSync(join(tmpdir(), 'nd-out-')),
        env: { PAGES_BASE_PATH: '/docs-fixture' },
      })
    ).outDir;
    // The CLI builds the same site at the domain root.
    rootBase = mkdtempSync(join(tmpdir(), 'nd-out-'));
    await run(process.execPath, [CLI, 'build', '--root', copy(), '--out', rootBase], {
      env: { ...process.env, PAGES_BASE_PATH: '' },
    });
  }, 240_000);

  test('writes every page and generated file', () => {
    const written = files(based);
    for (const path of [
      'index.html',
      'getting-started/index.html',
      'guides/index.html',
      'guides/setup/index.html',
      'changelog/index.html',
      'api/greeting/index.html',
      '404.html',
      'sitemap.xml',
      'llms.txt',
      'search-index.json',
      '.nojekyll',
      'robots-fixture.txt',
    ]) {
      expect(written).toContain(path);
    }
    expect(written.some((path) => path.includes('_partial'))).toBe(false);
    expect(written.some((path) => path.includes('.vite'))).toBe(false);
  });

  test('prerenders the content into the HTML', () => {
    const html = read(based, 'getting-started/index.html');
    expect(html).toMatch(
      /<html lang="en" data-nt-theme="site" data-nt-mode="system" style="--nd-accent: #[\da-f]{6}; --nd-accent-ink: #[\da-f]{6}">/,
    );
    expect(html).toContain('Welcome to the fixture.');
    expect(html).toContain('class="nd-callout"');
    expect(html).toMatch(/<pre class="[^"]*shiki/);
    expect(html).toContain('nt-badge');
    expect(html).toContain('pnpm add -D @getnothing/docs');
    expect(html.indexOf('localStorage')).toBeLessThan(html.indexOf('rel="stylesheet"'));
    expect(html).toMatch(/<link rel="stylesheet" href="\/docs-fixture\/assets\/[^"]+\.css">/);
  });

  test('generated pages can import @getnothing/docs without depending on it', () => {
    expect(read(based, 'api/greeting/index.html')).toMatch(/<kbd[^>]*>Enter<\/kbd>/);
  });

  test("pages() can highlight code with the site's Shiki themes", () => {
    const html = read(based, 'api/greeting/index.html');
    expect(html).toMatch(/<pre class="nd-code-pre shiki"[^>]*><code><span class="line">/);
    expect(html).toContain('--shiki-light:');
  });

  test('Markdown tables scroll in a focusable region named after their section, uniquely', () => {
    const html = read(based, 'guides/setup/index.html');
    expect(html).toMatch(
      /<div class="nd-table-scroll" role="region" aria-label="Requirements table" tabindex="0"><table>/,
    );
    expect(html).toContain('aria-label="Requirements table 2"');
  });

  test('keeps raw HTML in Markdown pages', () => {
    const html = read(based, 'guides/setup/index.html');
    expect(html).toContain('<summary>Raw HTML</summary>');
    expect(html).toContain('<kbd>Enter</kbd>');
  });

  test('renders the 404 page', () => {
    expect(read(based, '404.html')).toContain('Page not found');
  });

  test('prefixes every root-relative URL with the base', () => {
    for (const path of files(based).filter((file) => file.endsWith('.html'))) {
      for (const url of rootRelativeUrls(read(based, path)))
        expect(url, `${path}: ${url}`).toMatch(/^\/docs-fixture\//);
    }
  });

  test('works at the domain root', () => {
    expect(existsSync(join(rootBase, 'getting-started', 'index.html'))).toBe(true);
    for (const path of files(rootBase).filter((file) => file.endsWith('.html'))) {
      for (const url of rootRelativeUrls(read(rootBase, path))) expect(url, `${path}: ${url}`).not.toMatch(/^\/\//);
    }
    expect(read(rootBase, 'getting-started/index.html')).toContain('href="/guides/setup/"');
    expect(read(rootBase, 'sitemap.xml')).toContain('<loc>https://docs.getnothing.dev/getting-started/</loc>');
  });

  test('lists absolute URLs in the sitemap', () => {
    const urls = [...read(based, 'sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(urls).toContain('https://docs.getnothing.dev/docs-fixture/');
    expect(urls).toContain('https://docs.getnothing.dev/docs-fixture/getting-started/');
    expect(urls).toContain('https://docs.getnothing.dev/docs-fixture/api/greeting/');
    expect(urls).not.toContain('https://docs.getnothing.dev/docs-fixture/404/');
  });

  test('writes llms.txt and the search index', () => {
    const llms = read(based, 'llms.txt');
    expect(llms).toMatch(/^# Fixture\n\n> A small site/);
    expect(llms).toContain(
      '- [Getting started](https://docs.getnothing.dev/docs-fixture/getting-started/): Install the package',
    );
    const index: unknown = JSON.parse(read(based, 'search-index.json'));
    expect(JSON.stringify(index)).toContain('/guides/setup/');
  });

  test('without git, pages have no update date', () => {
    expect(read(based, 'getting-started/index.html')).not.toContain('Updated');
  });
});

describe('build with locales', () => {
  let out: string;

  beforeAll(async () => {
    const root = copy((dir) => {
      editConfig(
        dir,
        "contentDir: 'docs',",
        "contentDir: 'docs',\n  locales: ['en', 'fr', 'es'],\n  translations: { fr: { tagline: 'Un petit site.' } },",
      );
      mkdirSync(join(dir, 'docs', 'fr'));
      writeFileSync(
        join(dir, 'docs', 'fr', 'getting-started.mdx'),
        '---\ndescription: Installer et écrire une page.\n---\n\n# Bien démarrer\n\nSuivez [le guide](../guides/setup.md) ou [la suite](./guides/index.md).\n',
      );
    });
    out = (await build({ root, out: mkdtempSync(join(tmpdir(), 'nd-out-')), env: { PAGES_BASE_PATH: '/fx' } })).outDir;
  }, 240_000);

  test('prerenders every page in every locale', () => {
    const written = files(out);
    for (const prefix of ['', 'fr/', 'es/']) {
      for (const path of [
        'index.html',
        'getting-started/index.html',
        'guides/setup/index.html',
        'changelog/index.html',
        'api/greeting/index.html',
      ]) {
        expect(written).toContain(prefix + path);
      }
      expect(written).toContain(`${prefix}search-index.json`);
      expect(written).toContain(`${prefix}llms.txt`);
    }
    expect(written).toContain('fr/404.html');
    expect(written).toContain('es/404.html');
  });

  test('a translation: its language, its canonical URL and every alternate', () => {
    const html = read(out, 'fr/getting-started/index.html');
    expect(html).toMatch(/<html lang="fr" /);
    expect(html).toContain('<h1>Bien démarrer</h1>');
    expect(html).toContain('<link rel="canonical" href="https://docs.getnothing.dev/fx/fr/getting-started/">');
    expect(html).toContain(
      '<link rel="alternate" hreflang="en" href="https://docs.getnothing.dev/fx/getting-started/">',
    );
    expect(html).toContain(
      '<link rel="alternate" hreflang="fr" href="https://docs.getnothing.dev/fx/fr/getting-started/">',
    );
    expect(html).toContain(
      '<link rel="alternate" hreflang="x-default" href="https://docs.getnothing.dev/fx/getting-started/">',
    );
    expect(html).not.toContain('hreflang="es" href=');
    expect(html).toContain('<meta property="og:locale" content="fr_FR">');
    expect(html).toContain('<meta property="og:locale:alternate" content="en_US">');
    // Links lead to pages in French, translated or not.
    expect(html).toContain('href="/fx/fr/guides/setup/"');
    expect(html).toContain('href="/fx/fr/guides/"');
  });

  test('the original lists its translations too', () => {
    const html = read(out, 'getting-started/index.html');
    expect(html).toMatch(/<html lang="en" /);
    expect(html).toContain('<link rel="canonical" href="https://docs.getnothing.dev/fx/getting-started/">');
    expect(html).toContain(
      '<link rel="alternate" hreflang="fr" href="https://docs.getnothing.dev/fx/fr/getting-started/">',
    );
  });

  test('a missing translation: English content, a notice, canonical to the English page', () => {
    const html = read(out, 'es/getting-started/index.html');
    expect(html).toMatch(/<html lang="es" /);
    expect(html).toContain('Esta página aún no está traducida');
    expect(html).toContain('<article class="nd-article" data-nd-content="" lang="en">');
    expect(html).toContain('Welcome to the fixture.');
    expect(html).toContain('<link rel="canonical" href="https://docs.getnothing.dev/fx/getting-started/">');
    // The content's own links lead to the reader's locale, not back to the English site.
    const article = html.slice(html.indexOf('<article'), html.indexOf('</article>'));
    expect(article).toContain('href="/fx/es/guides/setup/"');
    expect(article).not.toContain('href="/fx/guides/setup/"');
  });

  test('the sitemap lists translations only, each with its alternates', () => {
    const sitemap = read(out, 'sitemap.xml');
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    expect(urls).toContain('https://docs.getnothing.dev/fx/fr/getting-started/');
    expect(urls).toContain('https://docs.getnothing.dev/fx/fr/');
    expect(urls).not.toContain('https://docs.getnothing.dev/fx/es/getting-started/');
    expect(urls).not.toContain('https://docs.getnothing.dev/fx/fr/guides/setup/');
    expect(urls.some((url) => url?.includes('/es/'))).toBe(false);
    expect(sitemap).toContain(
      '<xhtml:link rel="alternate" hreflang="fr" href="https://docs.getnothing.dev/fx/fr/getting-started/"/>',
    );
  });

  test('each locale has its search index and llms.txt', () => {
    expect(read(out, 'fr/search-index.json')).toContain('/fr/getting-started/');
    expect(read(out, 'fr/search-index.json')).not.toContain('"/getting-started/"');
    expect(read(out, 'es/search-index.json')).toContain('/es/guides/setup/');
    const llms = read(out, 'fr/llms.txt');
    expect(llms).toContain('> Un petit site.');
    expect(llms).toContain(
      '- [Bien démarrer](https://docs.getnothing.dev/fx/fr/getting-started/): Installer et écrire une page.',
    );
    expect(read(out, 'llms.txt')).toContain('- [fr](https://docs.getnothing.dev/fx/fr/llms.txt)');
  });

  test('the header switches language on the same page', () => {
    const html = read(out, 'es/guides/setup/index.html');
    expect(html).toContain('<nav class="nd-locales nd-header-locales" aria-label="Idioma">');
    expect(html).toMatch(/<a href="\/fx\/fr\/guides\/setup\/" lang="fr" hrefLang="fr">FR/i);
    expect(html).toMatch(/<a href="\/fx\/es\/guides\/setup\/" lang="es" hrefLang="es" aria-current="page">ES/i);
  });

  test('the 404 of each locale speaks its language', () => {
    expect(read(out, 'fr/404.html')).toContain('Page introuvable');
    expect(read(out, '404.html')).toContain('Page not found');
  });
});

describe('build failures and options', () => {
  test('a broken link fails the build and names the page', async () => {
    const root = copy((dir) =>
      writeFileSync(join(dir, 'docs', 'broken.md'), '# Broken\n\nSee [nothing](./nope.mdx).\n'),
    );
    await expect(build({ root, out: mkdtempSync(join(tmpdir(), 'nd-out-')), env: {} })).rejects.toThrow(
      /\/broken\/ → \.\/nope\.mdx/,
    );
  }, 120_000);

  test('an output directory over the content folder fails the build and leaves the sources alone', async () => {
    const root = copy();
    await expect(build({ root, out: 'docs', env: {} })).rejects.toThrow(/would overwrite/);
    expect(existsSync(join(root, 'docs', 'getting-started.mdx'))).toBe(true);
    await expect(build({ root, out: '.', env: {} })).rejects.toThrow(/would/);
  }, 120_000);

  test('a static file colliding with a generated one fails the build', async () => {
    const root = copy((dir) => writeFileSync(join(dir, 'public-static', 'llms.txt'), 'mine\n'));
    await expect(build({ root, out: mkdtempSync(join(tmpdir(), 'nd-out-')), env: {} })).rejects.toThrow(/llms\.txt/);
  }, 120_000);

  test('with llms off, a static llms.txt is kept as is, and the accent reaches <html>', async () => {
    const root = copy((dir) => {
      writeFileSync(join(dir, 'public-static', 'llms.txt'), 'mine\n');
      editConfig(dir, "version: '1.2.3',", "version: '1.2.3',\n  llms: false,\n  accent: '#0e5a85',");
    });
    const { outDir } = await build({ root, out: mkdtempSync(join(tmpdir(), 'nd-out-')), env: {} });
    expect(read(outDir, 'llms.txt')).toBe('mine\n');
    expect(read(outDir, 'index.html')).toContain('style="--nd-accent: #0e5a85; --nd-accent-ink: #ffffff"');
  }, 120_000);
});

describe('package resolution', () => {
  test('pages can import the getnothing packages docs depends on, even when the site does not', async () => {
    const root = copy();
    // The site's own node_modules holds only React (as icons, which cannot depend on ui: ui depends on icons).
    rmSync(join(root, 'node_modules'));
    mkdirSync(join(root, 'node_modules'));
    for (const name of ['react', 'react-dom']) {
      symlinkSync(join(PACKAGE, 'node_modules', name), join(root, 'node_modules', name));
    }
    writeFileSync(
      join(root, 'src', 'api-page.tsx'),
      "import { Badge } from '@getnothing/ui';\n\nexport default function ApiPage() {\n  return <Badge>From ui</Badge>;\n}\n",
    );
    const { outDir } = await build({ root, out: mkdtempSync(join(tmpdir(), 'nd-out-')), env: {} });
    expect(read(outDir, 'api/greeting/index.html')).toMatch(/class="nt-badge[^"]*"[^>]*>From ui</);
  }, 120_000);

  test('a site without React of its own builds with the React of docs', async () => {
    const root = copy();
    // As the cli and mcp repos: no React, no ui, nothing but Markdown.
    rmSync(join(root, 'node_modules'));
    mkdirSync(join(root, 'node_modules'));
    const { outDir } = await build({ root, out: mkdtempSync(join(tmpdir(), 'nd-out-')), env: {} });
    expect(read(outDir, 'getting-started/index.html')).toContain('<h1');
    expect(read(outDir, 'api/greeting/index.html')).toMatch(/The (<!-- -->)?Greeting(<!-- -->)? component/);
  }, 120_000);
});

describe('cli', () => {
  test('an unknown command prints the usage and exits 1', async () => {
    const result = await run(process.execPath, [CLI, 'nope']).catch((error: unknown) => error);
    expect(result).toMatchObject({ code: 1 });
    expect(String((result as { stderr: string }).stderr)).toContain('Usage: nothing-docs <dev|build|preview|i18n>');
  });
});
