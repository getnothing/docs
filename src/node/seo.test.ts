import type { ResolvedConfig } from '../config/types.ts';
import type { PageEntry } from '../content/routes.ts';
import { absoluteUrl, type LocaleHead } from '../i18n/head.ts';
import { clip, duplicateDescriptions, firstParagraph, headTags, ogImageFile, pageHead, type HeadInput } from './seo.ts';

const config: ResolvedConfig = {
  root: '/repo',
  base: '/',
  project: 'ui',
  title: 'nothing ui',
  tagline: 'Accessible React components.',
  repo: 'getnothing/ui',
  repoUrl: 'https://github.com/getnothing/ui',
  version: '0.4.0',
  theme: 'site',
  accent: '#2f4bd8',
  accentForeground: '#ffffff',
  css: null,
  contentDir: '/repo/docs',
  home: {},
  nav: [],
  sidebar: 'auto',
  changelog: '/repo/CHANGELOG.md',
  pages: null,
  static: [],
  llms: true,
  editBranch: 'main',
  siteUrl: 'https://ui.getnothing.dev',
  seo: { title: null, description: null, images: true, favicon: null },
  locales: ['en'],
  defaultLocale: 'en',
  translations: {},
};

const page = (overrides: Partial<PageEntry> = {}): PageEntry => ({
  route: '/guides/setup/',
  kind: 'content',
  file: '/repo/docs/guides/setup.md',
  title: 'Setup',
  description: 'Install nothing ui, import its styles once and render your first accessible component.',
  frontmatter: {},
  sidebar: { group: 'guides', order: 1, label: 'Setup' },
  editUrl: null,
  updated: '2026-12-01T10:00:00+01:00',
  locale: 'en',
  key: overrides.route ?? '/guides/setup/',
  translated: true,
  ...overrides,
});

const home = page({ route: '/', kind: 'home', file: null, title: 'nothing ui', description: null, updated: null });
const notFound = page({ route: '/404/', kind: 'not-found', file: null, title: 'Page not found', description: null });

/** A single-language page's `localeHead`: its own canonical, no alternates. */
const englishHead = (entry: PageEntry, site = config): LocaleHead => ({
  lang: 'en',
  canonical: entry.kind === 'not-found' ? null : absoluteUrl(site, entry.route),
  alternates: [],
  ogLocale: 'en_US',
  ogLocaleAlternates: [],
});

const input = (overrides: Partial<HeadInput> = {}): HeadInput => {
  const entry = overrides.page ?? page();
  return {
    config,
    page: entry,
    html: '',
    crumbs: [{ label: 'Guides', route: null }],
    searchable: true,
    locale: englishHead(entry, overrides.config ?? config),
    ...overrides,
  };
};

const graph = (jsonLd: Record<string, unknown> | null) => {
  const nodes = jsonLd?.['@graph'];
  return Array.isArray(nodes) ? (nodes as Array<Record<string, unknown>>) : [];
};
const node = (jsonLd: Record<string, unknown> | null, type: string) => graph(jsonLd).find((n) => n['@type'] === type);

describe('urls', () => {
  test('each page has its own image file', () => {
    expect(ogImageFile('/')).toBe('og/index.png');
    expect(ogImageFile('/guides/setup/')).toBe('og/guides/setup.png');
  });
});

describe('clip', () => {
  test('keeps short text and cuts long text at a word', () => {
    expect(clip('  a  short\ntext ', 160)).toBe('a short text');
    const cut = clip('word '.repeat(50), 30);
    expect(cut.length).toBeLessThanOrEqual(30);
    expect(cut).toMatch(/word…$/);
  });
});

describe('firstParagraph', () => {
  test('reads the first paragraph of the content, not the lead or code', () => {
    const html =
      '<main><p>Outside</p><article data-nd-content=""><h1>T</h1><p class="nd-lead">Lead</p>' +
      '<pre><p>code</p></pre><div><p>  The <strong>first</strong>\nparagraph. </p></div><p>Second</p></article></main>';
    expect(firstParagraph(html)).toBe('The first paragraph.');
  });

  test('is null without content', () => {
    expect(firstParagraph('<div><p>Home</p></div>')).toBeNull();
  });
});

describe('pageHead: titles', () => {
  test('a page is "Page · Project"', () => {
    expect(pageHead(input()).head.title).toBe('Setup · nothing ui');
  });

  test('a page whose full title is too long drops the project', () => {
    const long = 'A very long page title about keyboard interactions';
    expect(pageHead(input({ page: page({ title: long }) })).head.title).toBe(long);
  });

  test('frontmatter seo.title wins and is the preview title', () => {
    const { head } = pageHead(input({ page: page({ frontmatter: { seo: { title: 'Install nothing ui' } } }) }));
    expect(head.title).toBe('Install nothing ui');
    expect(head.socialTitle).toBe('Install nothing ui');
  });

  test('a title over 60 characters warns', () => {
    const title = 'x'.repeat(61);
    const { warnings } = pageHead(input({ page: page({ frontmatter: { seo: { title } } }) }));
    expect(warnings.join('\n')).toMatch(/61 characters/);
  });

  test('the home is "Project — claim" when the tagline fits', () => {
    expect(pageHead(input({ page: home })).head.title).toBe('nothing ui — Accessible React components');
  });

  test('a long tagline gives the project name alone and a warning to set seo.title', () => {
    const long = { ...config, tagline: 'An accessible React 19 design system with headless primitives and themes.' };
    const { head, warnings } = pageHead(input({ config: long, page: home }));
    expect(head.title).toBe('nothing ui');
    expect(warnings.join('\n')).toMatch(/seo\.title/);
  });

  test('config seo.title and seo.description set the home', () => {
    const seo = { ...config.seo, title: 'nothing ui — accessible React components', description: 'D'.repeat(80) };
    const { head } = pageHead(input({ config: { ...config, seo }, page: home }));
    expect(head.title).toBe(seo.title);
    expect(head.description).toBe(seo.description);
  });
});

describe('pageHead: descriptions', () => {
  test('frontmatter seo.description, then description, then the first paragraph', () => {
    const seo = page({ frontmatter: { seo: { description: 'S'.repeat(80) } } });
    expect(pageHead(input({ page: seo })).head.description).toBe('S'.repeat(80));
    expect(pageHead(input()).head.description).toBe(page().description);
    const html = `<article data-nd-content=""><p>${'From the first paragraph. '.repeat(3)}</p></article>`;
    expect(pageHead(input({ page: page({ description: null }), html })).head.description).toMatch(/^From the first/);
  });

  test('a long description is cut to 160 and warns; a short one warns', () => {
    const long = pageHead(input({ page: page({ description: 'word '.repeat(60) }) }));
    expect(long.head.description?.length).toBeLessThanOrEqual(160);
    expect(long.warnings.join('\n')).toMatch(/cut to 160/);
    expect(pageHead(input({ page: page({ description: 'Short.' }) })).warnings.join('\n')).toMatch(/aim for 70/);
  });

  test('a page without any description warns', () => {
    expect(pageHead(input({ page: page({ description: null }) })).warnings.join('\n')).toMatch(/no description/);
  });

  test('duplicates are reported with their routes', () => {
    const warnings = duplicateDescriptions([
      { route: '/a/', description: 'Same.' },
      { route: '/b/', description: 'Same.' },
      { route: '/c/', description: 'Other.' },
    ]);
    expect(warnings).toEqual(['the same description on /a/, /b/: "Same."']);
  });
});

describe('pageHead: indexing and previews', () => {
  test('a page is indexed with large previews, canonical on its own URL', () => {
    const { head } = pageHead(input());
    expect(head.canonical).toBe('https://ui.getnothing.dev/guides/setup/');
    expect(head.robots).toBe('index, follow, max-image-preview:large');
    expect(head.type).toBe('article');
    expect(head.image).toEqual({
      url: 'https://ui.getnothing.dev/og/guides/setup.png',
      alt: 'Setup, in the nothing ui documentation',
      width: 1200,
      height: 630,
    });
    expect(head.feed).toBe('https://ui.getnothing.dev/changelog.xml');
  });

  test('hidden pages and the 404 are not indexed; the 404 has no canonical and no structured data', () => {
    expect(pageHead(input({ page: page({ frontmatter: { hidden: true } }) })).head.robots).toBe('noindex');
    const { head, warnings } = pageHead(input({ page: notFound }));
    expect(head.robots).toBe('noindex');
    expect(head.canonical).toBeNull();
    expect(head.jsonLd).toBeNull();
    expect(head.image?.url).toBe('https://ui.getnothing.dev/og/index.png');
    expect(warnings).toEqual([]);
  });

  test('without images the card is a summary', () => {
    const { head } = pageHead(input({ config: { ...config, seo: { ...config.seo, images: false } } }));
    expect(head.image).toBeNull();
    expect(headTags(head, { name: 'nothing ui', feedTitle: 'f' }, englishHead(page()))).toContain(
      '<meta name="twitter:card" content="summary">',
    );
  });
});

describe('pageHead: structured data', () => {
  test('a library home is a WebSite with a search action and a SoftwareSourceCode', () => {
    const { head } = pageHead(input({ page: home }));
    expect(node(head.jsonLd, 'WebSite')).toMatchObject({
      '@id': 'https://ui.getnothing.dev/#website',
      url: 'https://ui.getnothing.dev/',
      inLanguage: 'en',
      potentialAction: {
        '@type': 'SearchAction',
        target: { urlTemplate: 'https://ui.getnothing.dev/?q={search_term_string}' },
        'query-input': 'required name=search_term_string',
      },
    });
    expect(node(head.jsonLd, 'SoftwareSourceCode')).toMatchObject({
      name: 'nothing ui',
      codeRepository: 'https://github.com/getnothing/ui',
      programmingLanguage: 'TypeScript',
      license: 'https://opensource.org/licenses/MIT',
      version: '0.4.0',
      author: { '@type': 'Organization', name: 'getnothing', sameAs: ['https://github.com/getnothing'] },
    });
  });

  test('no search action when there is nothing to search', () => {
    const { head } = pageHead(input({ page: home, searchable: false }));
    expect(node(head.jsonLd, 'WebSite')).not.toHaveProperty('potentialAction');
  });

  test('the org landing is a WebSite and the Organization, with its logo', () => {
    const website = { ...config, project: 'website' as const, siteUrl: 'https://getnothing.dev' };
    const { head } = pageHead(input({ config: website, page: home }));
    expect(node(head.jsonLd, 'SoftwareSourceCode')).toBeUndefined();
    expect(node(head.jsonLd, 'Organization')).toMatchObject({
      '@id': 'https://getnothing.dev/#organization',
      url: 'https://getnothing.dev/',
      logo: { url: 'https://getnothing.dev/icon-512.png' },
    });
    expect(node(head.jsonLd, 'WebSite')?.publisher).toEqual({ '@id': 'https://getnothing.dev/#organization' });
  });

  test('a doc page is a TechArticle with its breadcrumb trail and last commit date', () => {
    const crumbs = [
      { label: 'Guides', route: '/guides/' },
      { label: 'Group without page', route: null },
    ];
    const { head } = pageHead(input({ crumbs }));
    expect(node(head.jsonLd, 'BreadcrumbList')).toEqual({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'nothing ui', item: 'https://ui.getnothing.dev/' },
        { '@type': 'ListItem', position: 2, name: 'Guides', item: 'https://ui.getnothing.dev/guides/' },
        { '@type': 'ListItem', position: 3, name: 'Setup', item: 'https://ui.getnothing.dev/guides/setup/' },
      ],
    });
    expect(node(head.jsonLd, 'TechArticle')).toMatchObject({
      headline: 'Setup',
      url: 'https://ui.getnothing.dev/guides/setup/',
      dateModified: '2026-12-01T10:00:00+01:00',
      image: 'https://ui.getnothing.dev/og/guides/setup.png',
      isPartOf: { '@id': 'https://ui.getnothing.dev/#website' },
    });
  });
});

describe('pageHead: languages', () => {
  const multilingual: ResolvedConfig = {
    ...config,
    seo: { ...config.seo, title: 'nothing ui — React components', description: 'English description.' },
    locales: ['en', 'fr', 'es'],
    translations: {
      fr: {
        tagline: 'Des composants React accessibles.',
        seo: {
          title: 'nothing ui — composants React accessibles',
          description:
            'Des composants React accessibles, testés au clavier et au lecteur d’écran, pour vos interfaces.',
        },
      },
      es: { tagline: 'Componentes React accesibles.' },
    },
  };
  const french: LocaleHead = {
    lang: 'fr',
    canonical: 'https://ui.getnothing.dev/fr/',
    alternates: [
      { hreflang: 'en', href: 'https://ui.getnothing.dev/' },
      { hreflang: 'fr', href: 'https://ui.getnothing.dev/fr/' },
      { hreflang: 'x-default', href: 'https://ui.getnothing.dev/' },
    ],
    ogLocale: 'fr_FR',
    ogLocaleAlternates: ['en_US'],
  };
  const frenchHome = page({ ...home, route: '/fr/', key: '/', locale: 'fr' });

  test("a translated home takes translations.<locale>.seo, its language's URLs and image", () => {
    const { head, warnings } = pageHead(input({ config: multilingual, page: frenchHome, locale: french }));
    expect(head.title).toBe('nothing ui — composants React accessibles');
    expect(head.description).toMatch(/^Des composants React accessibles, testés/);
    expect(head.canonical).toBe('https://ui.getnothing.dev/fr/');
    expect(head.image?.url).toBe('https://ui.getnothing.dev/og/fr.png');
    expect(head.image?.alt).toBe('nothing ui: Des composants React accessibles.');
    expect(node(head.jsonLd, 'WebSite')).toMatchObject({
      url: 'https://ui.getnothing.dev/fr/',
      inLanguage: 'fr',
      potentialAction: { target: { urlTemplate: 'https://ui.getnothing.dev/fr/?q={search_term_string}' } },
    });
    expect(warnings).toEqual([]);
  });

  test('a translation without seo builds its title from its own tagline, not the English seo', () => {
    const spanish = page({ ...home, route: '/es/', key: '/', locale: 'es' });
    const { head } = pageHead(input({ config: multilingual, page: spanish, locale: { ...french, lang: 'es' } }));
    expect(head.title).toBe('nothing ui — Componentes React accesibles');
    expect(head.description).toBe('Componentes React accesibles.');
  });

  test('a translated page names its image in its language', () => {
    const entry = page({ route: '/fr/guides/setup/', key: '/guides/setup/', locale: 'fr', title: 'Installation' });
    const { head } = pageHead(input({ config: multilingual, page: entry, locale: french }));
    expect(head.image).toMatchObject({
      url: 'https://ui.getnothing.dev/og/fr/guides/setup.png',
      alt: 'Installation, dans la documentation de nothing ui',
    });
    expect(node(head.jsonLd, 'TechArticle')).toMatchObject({ inLanguage: 'fr' });
    expect(node(head.jsonLd, 'BreadcrumbList')).toMatchObject({
      itemListElement: [{ position: 1, item: 'https://ui.getnothing.dev/fr/' }, {}],
    });
  });

  test("a page shown untranslated points at its original: canonical, image and language; it doesn't warn", () => {
    const entry = page({
      route: '/es/guides/setup/',
      key: '/guides/setup/',
      locale: 'es',
      translated: false,
      description: 'Short.',
    });
    const locale = { ...french, lang: 'es' as const, canonical: 'https://ui.getnothing.dev/guides/setup/' };
    const { head, warnings } = pageHead(input({ config: multilingual, page: entry, locale }));
    expect(head.canonical).toBe('https://ui.getnothing.dev/guides/setup/');
    expect(head.language).toBe('en');
    expect(head.image?.url).toBe('https://ui.getnothing.dev/og/guides/setup.png');
    expect(node(head.jsonLd, 'TechArticle')).toMatchObject({ inLanguage: 'en' });
    expect(warnings).toEqual([]);
  });

  test('head tags carry one canonical, the hreflang alternates and the Open Graph locales', () => {
    const { head } = pageHead(input({ config: multilingual, page: frenchHome, locale: french }));
    const html = headTags(head, { name: 'nothing ui', feedTitle: 'f' }, french).join('\n');
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).toContain('<link rel="alternate" hreflang="fr" href="https://ui.getnothing.dev/fr/">');
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://ui.getnothing.dev/">');
    expect(html).toContain('<meta property="og:locale" content="fr_FR">');
    expect(html).toContain('<meta property="og:locale:alternate" content="en_US">');
  });

  test('a long translated home title warns with the key to set', () => {
    const long = {
      ...multilingual,
      translations: { fr: { tagline: 'Une phrase bien trop longue pour un titre de page.' } },
    };
    const { warnings } = pageHead(input({ config: long, page: frenchHome, locale: french }));
    expect(warnings[0]).toContain('/fr/:');
    expect(warnings[0]).toContain('translations.fr.seo.title');
  });
});

describe('headTags', () => {
  test('writes every tag, escaped, with the JSON-LD safe inside a script', () => {
    const { head } = pageHead(input({ page: page({ title: 'A "quoted" </script> title' }) }));
    const html = headTags(head, { name: 'nothing ui', feedTitle: 'nothing ui changelog' }, englishHead(page())).join(
      '\n',
    );
    for (const tag of [
      '<link rel="canonical" href="https://ui.getnothing.dev/guides/setup/">',
      '<meta property="og:type" content="article">',
      '<meta property="og:site_name" content="nothing ui">',
      '<meta property="og:url" content="https://ui.getnothing.dev/guides/setup/">',
      '<meta property="og:locale" content="en_US">',
      '<meta property="og:image:width" content="1200">',
      '<meta property="og:image:height" content="630">',
      '<meta name="twitter:card" content="summary_large_image">',
      '<meta name="robots" content="index, follow, max-image-preview:large">',
      '<link rel="alternate" type="application/atom+xml" title="nothing ui changelog" href="https://ui.getnothing.dev/changelog.xml">',
    ]) {
      expect(html).toContain(tag);
    }
    expect(html).toContain('<meta property="og:title" content="A &quot;quoted&quot; &lt;/script&gt; title">');
    expect(html).not.toContain('</script> title');
    const script = /<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)?.[1] ?? '';
    expect(JSON.parse(script)).toEqual(head.jsonLd);
  });
});
