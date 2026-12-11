import type { DocsConfig } from './src/index.ts';

export default {
  project: 'docs',
  title: 'nothing docs',
  tagline: 'Documentation sites for every getnothing project, built from Markdown and prerendered.',
  repo: 'getnothing/docs',
  version: { from: 'package.json' },
  contentDir: 'docs',
  changelog: './CHANGELOG.md',
  home: {
    install: 'pnpm add -D @getnothing/docs',
    actions: [
      { label: 'Get started', href: '/getting-started/', variant: 'primary' },
      { label: 'Configuration', href: '/configuration/', variant: 'secondary' },
    ],
    features: [
      {
        title: 'Markdown first',
        description: 'Pages are Markdown or MDX files. Every nothing ui component works in MDX without an import.',
        icon: 'markdown-logo',
      },
      {
        title: 'Prerendered',
        description: 'Every page is static HTML, readable without JavaScript, then hydrated with React 19.',
        icon: 'lightning',
      },
      {
        title: 'Accessible',
        description: 'Landmarks, a skip link, keyboard search and an axe-clean layout in light and dark.',
        icon: 'wheelchair',
      },
      {
        title: 'Search built in',
        description: 'A local index built from the rendered pages. No service, no key, works offline.',
        icon: 'magnifying-glass',
      },
      {
        title: 'One family of sites',
        description: 'The same header, project switcher and themes on every getnothing project.',
        icon: 'squares-four',
      },
      {
        title: 'Read by agents',
        description: 'Each site writes llms.txt and a sitemap next to its pages.',
        icon: 'robot',
      },
    ],
  },
  nav: [
    { label: 'Docs', href: '/getting-started/' },
    { label: 'Releases', href: 'https://github.com/getnothing/docs/releases' },
  ],
} satisfies DocsConfig;
