import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { resolveConfig } from '../config/resolve.ts';
import type { DocsConfig } from '../config/types.ts';
import { collectPages } from '../content/routes.ts';
import { buildSidebar } from '../content/sidebar.ts';
import { generatedPageModule, iconsModule, routesModule, siteDataFor, stylesModule } from './virtual.ts';

async function fixture(extra: Partial<DocsConfig> = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'nothing-docs-virtual-')));
  const files: Record<string, string> = {
    'docs/getting-started.mdx': '# Getting started\n',
    'docs/guides/setup.md': '# Setup\n',
    'CHANGELOG.md': '# Changelog\n',
    'src/x.tsx': 'export default () => null;\n',
    'src/x.meta.ts': 'export const meta = {};\n',
  };
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  const config = await resolveConfig(
    root,
    {
      project: 'docs',
      title: 'Site',
      tagline: 'T',
      repo: 'getnothing/docs',
      changelog: './CHANGELOG.md',
      pages: () => [
        {
          route: '/api/x/',
          title: 'X',
          module: 'src/x.tsx',
          imports: { meta: 'src/x.meta.ts' },
          props: { size: 'md' },
        },
      ],
      ...extra,
    },
    {},
  );
  const pages = await collectPages(config);
  return { root, config, pages };
}

describe('routesModule', () => {
  test('lazy-imports one module per page', async () => {
    const { config, pages } = await fixture();
    const source = routesModule(config, pages);
    expect(source.match(/\(\) => import\(/g)).toHaveLength(pages.length);
    for (const page of pages) expect(source).toContain(JSON.stringify(page.route));
  });

  test('imports the changelog file for its route', async () => {
    const { root, config, pages } = await fixture();
    const line = routesModule(config, pages)
      .split('\n')
      .find((entry) => entry.includes('"/changelog/"'));
    expect(line).toContain(JSON.stringify(join(root, 'CHANGELOG.md')));
  });

  test('routes generated pages through their own virtual module', async () => {
    const { config, pages } = await fixture();
    const line = routesModule(config, pages)
      .split('\n')
      .find((entry) => entry.includes('"/api/x/"'));
    expect(line).toContain('virtual:nothing-docs/page/0');
  });

  test('gives a translated generated page its own module, an untranslated one its original', async () => {
    const page = { route: '/api/x/', title: 'X', module: 'src/x.tsx' };
    const { config, pages } = await fixture({
      locales: ['en', 'fr', 'es'],
      pages: () => [page, { ...page, locale: 'fr', props: { size: 'grand' } }],
    });
    const lines = routesModule(config, pages).split('\n');
    const moduleOf = (route: string) => /page\/\d+/.exec(lines.find((line) => line.includes(`"${route}"`)) ?? '')?.[0];
    expect(moduleOf('/api/x/')).toBe('page/0');
    expect(moduleOf('/fr/api/x/')).toBe('page/1');
    expect(moduleOf('/es/api/x/')).toBe('page/0');
  });
});

describe('generatedPageModule', () => {
  test('imports the page and each namespace, and passes props', async () => {
    const { root, pages } = await fixture();
    const generated = pages.find((page) => page.kind === 'generated')?.generated;
    if (!generated) throw new Error('no generated page');
    const source = generatedPageModule(generated, root);
    expect(source).toContain(`import Page from ${JSON.stringify(join(root, 'src/x.tsx'))}`);
    expect(source).toMatch(/import \* as \w+ from "[^"]*src\/x\.meta\.ts"/);
    expect(source).toContain('"size":"md"');
    expect(source).toContain('export const toc = []');
  });
});

describe('siteDataFor', () => {
  test('is plain JSON with no path of this machine', async () => {
    const { root, config, pages } = await fixture({ static: [{ from: 'public', to: '.' }] });
    const data = siteDataFor(config, pages, { en: buildSidebar(pages, 'auto') }, { ui: '0.11.0' }, 1512);
    const json = JSON.stringify(data);
    expect(JSON.parse(json)).toEqual(data);
    expect(json).not.toContain(root);
    expect(json).not.toContain(tmpdir());
    expect(data.config).not.toHaveProperty('pages');
    expect(data.config).not.toHaveProperty('root');
    expect(data.pages.find((page) => page.route === '/getting-started/')).toEqual({
      route: '/getting-started/',
      locale: 'en',
      key: '/getting-started/',
      translated: true,
      kind: 'content',
      title: 'Getting started',
      description: null,
      editUrl: 'https://github.com/getnothing/docs/edit/main/docs/getting-started.mdx',
      updated: null,
    });
  });
});

describe('stylesModule', () => {
  test('imports the ui styles, the theme and the docs styles, resolved from this package', async () => {
    const { config } = await fixture({ theme: 'editorial' });
    const source = stylesModule(config);
    expect(source).toMatch(/import '\/[^']*\/ui\/dist\/styles\.css';/);
    expect(source).toMatch(/import '\/[^']*\/ui\/dist\/themes\/editorial\.css';/);
    expect(source).toMatch(/import '\/[^']*styles\/docs\.css';/);
    expect(source).not.toContain('recursive');
  });

  test('loads Recursive for the site theme', async () => {
    const { config } = await fixture();
    expect(stylesModule(config)).toMatch(/import '\/[^']*@fontsource-variable\/recursive\/full\.css';/);
  });

  test("imports the project's stylesheet last", async () => {
    const { config } = await fixture();
    const source = stylesModule({ ...config, css: '/site/docs/site.css' });
    expect(source.trim().split('\n').at(-1)).toBe("import '/site/docs/site.css';");
  });
});

describe('iconsModule', () => {
  const metadata = [
    { name: 'file-text', componentName: 'FileTextIcon' },
    { name: 'lightning', componentName: 'LightningIcon' },
  ];

  test('imports only the icons the features name', async () => {
    const { config } = await fixture({
      home: {
        features: [
          { title: 'A', description: 'a', icon: 'file-text' },
          { title: 'B', description: 'b' },
        ],
      },
    });
    expect(iconsModule(config, metadata)).toMatch(
      /^import \{ FileTextIcon \} from '\/[^']*\/icons\/dist\/index\.js';\nexport const icons = \{ "file-text": FileTextIcon \};\n$/,
    );
  });

  test('fails on an unknown icon', async () => {
    // @ts-expect-error -- not an icon name
    const { config } = await fixture({ home: { features: [{ title: 'A', description: 'a', icon: 'nope' }] } });
    expect(() => iconsModule(config, metadata)).toThrow(/unknown icon "nope"/);
  });
});
