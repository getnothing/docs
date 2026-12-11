import { mkdirSync, mkdtempSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PROJECT_ACCENTS } from '../projects.ts';
import { defineConfig } from './define-config.ts';
import { loadConfig } from './load.ts';
import { ConfigError, resolveConfig } from './resolve.ts';
import type { DocsConfig } from './types.ts';

function tempRoot(): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'nothing-docs-')));
  mkdirSync(join(root, 'docs'));
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'x', version: '1.2.3' }));
  return root;
}

const base: DocsConfig = { project: 'ui', title: 'nothing ui', tagline: 'Tagline.', repo: 'getnothing/ui' };

describe('defineConfig', () => {
  test('returns the config unchanged', () => {
    expect(defineConfig(base)).toBe(base);
  });
});

describe('resolveConfig', () => {
  test('resolves the root through symlinks, as Vite sees files', async () => {
    const real = mkdtempSync(join(tmpdir(), 'nothing-docs-real-'));
    mkdirSync(join(real, 'docs'));
    const link = join(mkdtempSync(join(tmpdir(), 'nothing-docs-link-')), 'site');
    symlinkSync(real, link);
    const resolved = await resolveConfig(
      link,
      { project: 'docs', title: 'T', tagline: 'T', repo: 'getnothing/docs' },
      {},
    );
    expect(resolved.root).toBe(realpathSync(real));
    expect(resolved.contentDir).toBe(join(realpathSync(real), 'docs'));
  });

  test('applies the defaults', async () => {
    const root = tempRoot();
    const config = await resolveConfig(root, base, {});
    expect(config.root).toBe(root);
    expect(config.contentDir).toBe(join(root, 'docs'));
    expect(config.llms).toBe(true);
    expect(config.editBranch).toBe('main');
    expect(config.theme).toBe('site');
    expect(config.home).toEqual({});
    expect(config.nav).toEqual([]);
    expect(config.sidebar).toBe('auto');
    expect(config.static).toEqual([]);
    expect(config.siteUrl).toBe('https://ui.getnothing.dev');
    expect(config.base).toBe('/');
    expect(config.version).toBeNull();
    expect(config.changelog).toBeNull();
    expect(config.accent).toBe(PROJECT_ACCENTS.ui);
    expect(config.css).toBeNull();
    expect(config.pages).toBeNull();
    expect(config.repoUrl).toBe('https://github.com/getnothing/ui');
  });

  test("defaults siteUrl to the project's own origin, the landing at the apex", async () => {
    const root = tempRoot();
    await expect(resolveConfig(root, { ...base, project: 'cli' }, {})).resolves.toMatchObject({
      siteUrl: 'https://cli.getnothing.dev',
    });
    await expect(resolveConfig(root, { ...base, project: 'website' }, {})).resolves.toMatchObject({
      siteUrl: 'https://getnothing.dev',
    });
    await expect(resolveConfig(root, { ...base, siteUrl: 'https://example.com/' }, {})).resolves.toMatchObject({
      siteUrl: 'https://example.com',
    });
  });

  test('reads the version from a package.json', async () => {
    const root = tempRoot();
    const config = await resolveConfig(root, { ...base, version: { from: './package.json' } }, {});
    expect(config.version).toBe('1.2.3');
  });

  test('keeps a literal version', async () => {
    const config = await resolveConfig(tempRoot(), { ...base, version: '0.1.0' }, {});
    expect(config.version).toBe('0.1.0');
  });

  test('takes the base path from PAGES_BASE_PATH', async () => {
    const config = await resolveConfig(tempRoot(), base, { PAGES_BASE_PATH: '/ui' });
    expect(config.base).toBe('/ui/');
  });

  test('rejects a missing content directory, naming it', async () => {
    await expect(resolveConfig(tempRoot(), { ...base, contentDir: 'nope' }, {})).rejects.toThrow(ConfigError);
    await expect(resolveConfig(tempRoot(), { ...base, contentDir: 'nope' }, {})).rejects.toThrow(/nope/);
  });

  test('rejects a missing changelog, naming it', async () => {
    await expect(resolveConfig(tempRoot(), { ...base, changelog: './MISSING.md' }, {})).rejects.toThrow(/MISSING\.md/);
  });

  test('rejects a missing version file, naming it', async () => {
    await expect(resolveConfig(tempRoot(), { ...base, version: { from: './nope.json' } }, {})).rejects.toThrow(
      /nope\.json/,
    );
  });

  test('accepts a home-only site', async () => {
    const config = await resolveConfig(tempRoot(), { ...base, contentDir: false }, {});
    expect(config.contentDir).toBeNull();
    expect(config.home).toEqual({});
  });

  test('rejects a site with neither home nor content', async () => {
    await expect(resolveConfig(tempRoot(), { ...base, contentDir: false, home: false }, {})).rejects.toThrow(
      /a site needs a home or content/,
    );
  });

  test('rejects a malformed repo', async () => {
    await expect(resolveConfig(tempRoot(), { ...base, repo: 'ui' as DocsConfig['repo'] }, {})).rejects.toThrow(
      /owner\/name/,
    );
  });

  test('resolves static entries and the changelog against the root', async () => {
    const root = tempRoot();
    writeFileSync(join(root, 'CHANGELOG.md'), '# Changelog\n');
    const config = await resolveConfig(
      root,
      { ...base, changelog: './CHANGELOG.md', static: [{ from: 'public', to: '.' }], accent: '#0e5a85' },
      {},
    );
    expect(config.changelog).toBe(join(root, 'CHANGELOG.md'));
    expect(config.static).toEqual([{ from: join(root, 'public'), to: '.' }]);
    expect(config.accent).toBe('#0e5a85');
    expect(config.accentForeground).toBe('#ffffff');
  });

  test("defaults the accent to the project's colour, with a readable ink", async () => {
    const config = await resolveConfig(tempRoot(), { ...base, project: 'config' }, {});
    expect(config.accent).toBe(PROJECT_ACCENTS.config);
    expect(config.accentForeground).toBe('#0b0c0e');
  });

  test('resolves a project stylesheet against the root and refuses a missing one', async () => {
    const root = tempRoot();
    writeFileSync(join(root, 'site.css'), '.x {}\n');
    expect((await resolveConfig(root, { ...base, css: 'site.css' }, {})).css).toBe(join(root, 'site.css'));
    await expect(resolveConfig(root, { ...base, css: 'nope.css' }, {})).rejects.toThrow(/css not found/);
  });
});

describe('loadConfig', () => {
  test('imports docs.config.ts', async () => {
    const root = tempRoot();
    writeFileSync(
      join(root, 'docs.config.ts'),
      "export default { project: 'ui', title: 'T', tagline: 'G', repo: 'getnothing/ui' };\n",
    );
    await expect(loadConfig(root)).resolves.toMatchObject({ title: 'T' });
  });

  test('rejects a missing docs.config.ts, naming the expected path', async () => {
    const root = tempRoot();
    await expect(loadConfig(root)).rejects.toThrow(join(root, 'docs.config.ts'));
  });

  test('rejects a config file without a default export', async () => {
    const root = tempRoot();
    writeFileSync(join(root, 'docs.config.ts'), 'export const x = 1;\n');
    await expect(loadConfig(root)).rejects.toThrow(/default export/);
  });
});

describe('resolveConfig locales', () => {
  test('defaults to English only', async () => {
    const resolved = await resolveConfig(tempRoot(), base, {});
    expect(resolved.locales).toEqual(['en']);
    expect(resolved.defaultLocale).toBe('en');
    expect(resolved.translations).toEqual({});
  });

  test('puts the default locale first', async () => {
    const resolved = await resolveConfig(tempRoot(), { ...base, locales: ['fr', 'es', 'en'] }, {});
    expect(resolved.locales).toEqual(['en', 'fr', 'es']);
  });

  test.each<[Partial<DocsConfig>, RegExp]>([
    [{ locales: [] }, /at least one/],
    // @ts-expect-error -- a site built from JavaScript can name any locale
    [{ locales: ['en', 'de'] }, /unknown locale "de" \(supported: en, fr, es\)/],
    [{ locales: ['en', 'fr', 'en'] }, /lists "en" twice/],
    [{ locales: ['fr', 'es'] }, /defaultLocale "en" is not one of locales \(fr, es\)/],
    [
      { locales: ['en', 'fr'], translations: { es: { title: 'x' } } },
      /translations\.es: not one of the site's other locales \(fr\)/,
    ],
    [{ locales: ['en', 'fr'], translations: { en: { title: 'x' } } }, /translations\.en/],
  ])('rejects %j', async (extra, message) => {
    await expect(resolveConfig(tempRoot(), { ...base, ...extra }, {})).rejects.toThrow(message);
  });
});
