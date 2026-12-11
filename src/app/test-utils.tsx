import type { SiteData } from './site-data.ts';

export function siteData(overrides: Partial<SiteData['config']> = {}): SiteData {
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
          { label: 'Storybook', href: 'https://getnothing.github.io/storybook/', variant: 'secondary' },
        ],
        features: [{ title: 'Accessible', description: 'APG patterns.', icon: 'wheelchair' }],
      },
      nav: [{ label: 'Changelog', href: '/changelog/' }],
      sidebar: 'auto',
      changelog: null,
      static: [],
      llms: true,
      editBranch: 'main',
      siteUrl: 'https://getnothing.github.io',
      ...overrides,
    },
    sidebar: [
      { label: 'Getting started', route: '/getting-started/' },
      {
        label: 'Components',
        children: [
          { label: 'Popover', route: '/components/popover/' },
          { label: 'Select', route: '/components/select/' },
        ],
      },
      { label: 'Guides', children: [{ label: 'Theming', route: '/guides/theming/' }] },
    ],
    pages: [
      { route: '/', kind: 'home', title: 'nothing ui', description: null, editUrl: null, updated: null },
      {
        route: '/getting-started/',
        kind: 'content',
        title: 'Getting started',
        description: 'Install and use.',
        editUrl: 'https://github.com/getnothing/ui/edit/main/docs/getting-started.md',
        updated: '2026-12-01T10:00:00+01:00',
      },
      {
        route: '/components/popover/',
        kind: 'content',
        title: 'Popover',
        description: null,
        editUrl: null,
        updated: null,
      },
      {
        route: '/components/select/',
        kind: 'content',
        title: 'Select',
        description: null,
        editUrl: null,
        updated: null,
      },
      { route: '/guides/theming/', kind: 'content', title: 'Theming', description: null, editUrl: null, updated: null },
      { route: '/404/', kind: 'not-found', title: 'Page not found', description: null, editUrl: null, updated: null },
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
