import type { SiteData, SitePage } from './site-data.ts';

/** A page of the default locale (`en`), translated. */
const page = (entry: Omit<SitePage, 'locale' | 'key' | 'translated'>): SitePage => ({
  ...entry,
  locale: 'en',
  key: entry.route,
  translated: true,
});

export function siteData(overrides: Partial<SiteData['config']> = {}): SiteData {
  const sidebar = [
    { label: 'Getting started', route: '/getting-started/' },
    {
      label: 'Components',
      children: [
        { label: 'Popover', route: '/components/popover/' },
        { label: 'Select', route: '/components/select/' },
      ],
    },
    { label: 'Guides', children: [{ label: 'Theming', route: '/guides/theming/' }] },
  ];
  return {
    config: {
      base: '/ui/',
      project: 'ui',
      title: 'nothing ui',
      tagline: 'Accessible React components.',
      repo: 'getnothing/ui',
      repoUrl: 'https://github.com/getnothing/ui',
      version: '0.11.0',
      theme: 'site',
      accent: '#2f4bd8',
      accentForeground: '#ffffff',
      css: null,
      contentDir: '/repo/docs',
      home: {
        install: 'pnpm add @getnothing/ui',
        actions: [
          { label: 'Get started', href: '/getting-started/', variant: 'primary' },
          { label: 'Storybook', href: 'https://storybook.getnothing.dev/', variant: 'secondary' },
        ],
        features: [{ title: 'Accessible', description: 'APG patterns.', icon: 'wheelchair' }],
      },
      nav: [{ label: 'Changelog', href: '/changelog/' }],
      sidebar: 'auto',
      changelog: null,
      static: [],
      llms: true,
      editBranch: 'main',
      siteUrl: 'https://ui.getnothing.dev',
      locales: ['en'],
      defaultLocale: 'en',
      translations: {},
      seo: { title: null, description: null, images: true, favicon: null },
      ...overrides,
    },
    sidebar,
    sidebars: { en: sidebar },
    pages: [
      page({ route: '/', kind: 'home', title: 'nothing ui', description: null, editUrl: null, updated: null }),
      page({
        route: '/getting-started/',
        kind: 'content',
        title: 'Getting started',
        description: 'Install and use.',
        editUrl: 'https://github.com/getnothing/ui/edit/main/docs/getting-started.md',
        updated: '2026-12-01T10:00:00+01:00',
      }),
      page({
        route: '/components/popover/',
        kind: 'content',
        title: 'Popover',
        description: null,
        editUrl: null,
        updated: null,
      }),
      page({
        route: '/components/select/',
        kind: 'content',
        title: 'Select',
        description: null,
        editUrl: null,
        updated: null,
      }),
      page({
        route: '/guides/theming/',
        kind: 'content',
        title: 'Theming',
        description: null,
        editUrl: null,
        updated: null,
      }),
      page({
        route: '/404/',
        kind: 'not-found',
        title: 'Page not found',
        description: null,
        editUrl: null,
        updated: null,
      }),
    ],
    versions: { ui: '0.11.0', icons: '0.1.0' },
    iconCount: 1512,
  };
}

export const Content = () => (
  <>
    <h2 id="install">Install</h2>
    <p>Run the command.</p>
    <h2 id="usage">Usage</h2>
  </>
);

/** `siteData()` in English, French and Spanish: French translates the home and Getting started, Spanish nothing. */
export function multilingualSiteData(): SiteData {
  const site = siteData({
    locales: ['en', 'fr', 'es'],
    translations: { fr: { title: 'nothing ui', tagline: 'Des composants React accessibles.' } },
  });
  const copies = (['fr', 'es'] as const).flatMap((locale) =>
    site.pages.map((entry) => {
      const translated =
        entry.kind === 'not-found' || (locale === 'fr' && (entry.route === '/' || entry.route === '/getting-started/'));
      return {
        ...entry,
        route: `/${locale}${entry.route}`,
        locale,
        translated,
        title: locale === 'fr' && entry.route === '/getting-started/' ? 'Bien démarrer' : entry.title,
      };
    }),
  );
  const localized = (locale: 'fr' | 'es') =>
    site.sidebar.map((node) => ({
      ...node,
      ...(node.route ? { route: `/${locale}${node.route}` } : {}),
      ...(node.children
        ? { children: node.children.map((child) => ({ ...child, route: `/${locale}${child.route ?? ''}` })) }
        : {}),
    }));
  return {
    ...site,
    pages: [...site.pages, ...copies],
    sidebars: { en: site.sidebar, fr: localized('fr'), es: localized('es') },
  };
}
