import manifest from './package.json' with { type: 'json' };
import type { DocsConfig } from './src/index.ts';
import { PROJECTS } from './src/projects.ts';

/** The spec sheet, counted from the package and the shell's own data. */
const SPECS = [
  { label: 'Themes', value: '4' },
  { label: 'Projects in the switcher', value: String(PROJECTS.length) },
  { label: 'Dependencies', value: String(Object.keys(manifest.dependencies).length) },
  { label: 'React', value: manifest.dependencies.react.replace(/^\^(\d+).*/, '$1') },
  { label: 'Node', value: manifest.engines.node.replace('>=', '') + ' or later' },
  { label: 'Licence', value: 'MIT' },
];

export default {
  project: 'docs',
  title: 'nothing docs',
  tagline: 'Documentation sites for every getnothing project, built from Markdown and prerendered.',
  repo: 'getnothing/docs',
  version: { from: 'package.json' },
  contentDir: 'docs/site',
  changelog: './CHANGELOG.md',
  home: {
    install: 'pnpm add -D @getnothing/docs',
    actions: [
      { label: 'Get started', href: '/getting-started/', variant: 'primary' },
      { label: 'Configuration', href: '/configuration/', variant: 'secondary' },
    ],
    demo: 'docs/_demo.tsx',
    features: [
      {
        title: 'Accent',
        description:
          "accent is the project's faceplate colour, any hex value: the device, the header rule and the primary key. Each project has its own by default.",
        icon: 'swatches',
      },
      {
        title: 'Light and dark',
        description:
          'Every page works in both. Readers pick light, dark or system in the header, and the choice is kept.',
        icon: 'circle-half',
      },
      {
        title: 'Four themes',
        description:
          'theme picks one of the four nothing ui themes for the whole site. The preview re-themes in place.',
        icon: 'palette',
      },
      {
        title: 'The home',
        description:
          'Hero, device, parts, specifications and contents, all from docs.config.ts and prerendered as static HTML.',
        icon: 'browser',
      },
      {
        title: 'One config file',
        description: 'docs.config.ts exports one typed object. The marked lines are the ones the controls changed.',
        icon: 'file-ts',
      },
      {
        title: 'Ink picked for contrast',
        description:
          'The ink on the accent is light or dark, whichever contrasts more. The readout shows the WCAG ratio it reaches.',
        icon: 'eyedropper',
      },
      {
        title: 'Markdown first',
        description: 'Pages are Markdown or MDX files. Every nothing ui component works in MDX without an import.',
        icon: 'markdown-logo',
      },
      {
        title: 'Search and llms.txt',
        description:
          'A local search index built from the rendered pages, with no service or key, and llms.txt and a sitemap for agents.',
        icon: 'magnifying-glass',
      },
    ],
    specs: SPECS,
  },
  nav: [
    { label: 'Docs', href: '/getting-started/' },
    { label: 'Releases', href: 'https://github.com/getnothing/docs/releases' },
  ],
} satisfies DocsConfig;
