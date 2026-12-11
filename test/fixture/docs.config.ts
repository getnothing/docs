import type { DocsConfig } from '../../src/index.ts';

export default {
  project: 'docs',
  title: 'Fixture',
  tagline: 'A small site that exercises every feature of nothing docs.',
  repo: 'getnothing/docs',
  version: '1.2.3',
  contentDir: 'docs',
  changelog: './CHANGELOG.md',
  static: [{ from: 'public-static', to: '.' }],
  home: {
    install: 'pnpm add @getnothing/docs',
    actions: [
      { label: 'Get started', href: '/getting-started/', variant: 'primary' },
      { label: 'GitHub', href: 'https://github.com/getnothing/docs', variant: 'secondary' },
    ],
    features: [
      {
        title: 'Markdown and MDX',
        description: 'Write pages in Markdown, use components where they help.',
        icon: 'file-text',
      },
      { title: 'Static', description: 'Every page is prerendered and readable without JavaScript.', icon: 'lightning' },
    ],
  },
  nav: [{ label: 'Changelog', href: '/changelog/' }],
  pages: async ({ highlight }) => [
    {
      route: '/api/greeting/',
      title: 'Greeting API',
      description: 'A page generated from code.',
      module: 'src/api-page.tsx',
      props: { name: 'Greeting', example: await highlight("const greeting = 'hello';", 'ts') },
      sidebar: { group: 'API' },
      toc: [
        { id: 'props', text: 'Props', depth: 2 },
        { id: 'example', text: 'Example', depth: 2 },
      ],
    },
  ],
} satisfies DocsConfig;
