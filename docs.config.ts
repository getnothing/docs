import manifest from './package.json' with { type: 'json' };
import type { DocsConfig } from './src/index.ts';
import { PROJECTS } from './src/projects.ts';

const nodeVersion = manifest.engines.node.replace('>=', '');

/** The spec sheet, counted from the package and the shell's own data. */
const specs = [
  { label: 'Themes', value: '4' },
  { label: 'Projects in the switcher', value: String(PROJECTS.length) },
  { label: 'Dependencies', value: String(Object.keys(manifest.dependencies).length) },
  { label: 'React', value: manifest.dependencies.react.replace(/^\^(\d+).*/, '$1') },
  { label: 'Node', value: `${nodeVersion} or later` },
  { label: 'Licence', value: 'MIT' },
];

/** The English list with another language's words, item by item, in the same order. */
function translate<T extends object>(items: T[], words: Array<Partial<T>>): T[] {
  return items.map((item, index) => ({ ...item, ...words[index] }));
}

const actions = [
  { label: 'Get started', href: '/getting-started/', variant: 'primary' as const },
  { label: 'Configuration', href: '/configuration/', variant: 'secondary' as const },
];

const features = [
  {
    title: 'Accent',
    description:
      "accent is the project's faceplate colour, any hex value: the device, the header rule and the primary key. Each project has its own by default.",
    icon: 'swatches' as const,
  },
  {
    title: 'Light and dark',
    description: 'Every page works in both. Readers pick light, dark or system in the header, and the choice is kept.',
    icon: 'circle-half' as const,
  },
  {
    title: 'Four themes',
    description: 'theme picks one of the four nothing ui themes for the whole site. The preview re-themes in place.',
    icon: 'palette' as const,
  },
  {
    title: 'The home',
    description:
      'Hero, device, parts, specifications and contents, all from docs.config.ts and prerendered as static HTML.',
    icon: 'browser' as const,
  },
  {
    title: 'One config file',
    description: 'docs.config.ts exports one typed object. The marked lines are the ones the controls changed.',
    icon: 'file-ts' as const,
  },
  {
    title: 'Ink picked for contrast',
    description:
      'The ink on the accent is light or dark, whichever contrasts more. The readout shows the WCAG ratio it reaches.',
    icon: 'eyedropper' as const,
  },
  {
    title: 'Markdown first',
    description: 'Pages are Markdown or MDX files. Every nothing ui component works in MDX without an import.',
    icon: 'markdown-logo' as const,
  },
  {
    title: 'Search and llms.txt',
    description:
      'A local search index built from the rendered pages, with no service or key, and llms.txt and a sitemap for agents.',
    icon: 'magnifying-glass' as const,
  },
];

const nav = [
  { label: 'Docs', href: '/getting-started/' },
  { label: 'Releases', href: 'https://github.com/getnothing/docs/releases' },
];

export default {
  project: 'docs',
  title: 'nothing docs',
  tagline: 'Documentation sites for every getnothing project, built from Markdown and prerendered.',
  seo: {
    title: 'nothing docs — documentation sites from Markdown',
    description:
      'Documentation sites for every getnothing project: Markdown and MDX prerendered with nothing ui, with search, link previews and llms.txt.',
  },
  repo: 'getnothing/docs',
  version: { from: 'package.json' },
  contentDir: 'docs/site',
  changelog: './CHANGELOG.md',
  home: {
    install: 'pnpm add -D @getnothing/docs',
    actions,
    demo: 'docs/_demo.tsx',
    features,
    specs,
  },
  nav,
  locales: ['en', 'fr', 'es'],
  translations: {
    fr: {
      tagline:
        'Les sites de documentation de chaque projet getnothing, générés depuis du Markdown et prérendus en HTML statique.',
      seo: {
        title: 'nothing docs — sites de documentation en Markdown',
        description:
          'Les sites de documentation de chaque projet getnothing : Markdown et MDX prérendus avec nothing ui, avec recherche, aperçus de lien et llms.txt.',
      },
      nav: translate(nav, [{ label: 'Documentation' }, { label: 'Versions' }]),
      home: {
        actions: translate(actions, [{ label: 'Bien démarrer' }, { label: 'Configuration' }]),
        features: translate(features, [
          {
            title: 'Accent',
            description:
              'accent est la couleur de façade du projet, n’importe quelle valeur hexadécimale : l’appareil, le filet de l’en-tête et la touche principale. Chaque projet a la sienne par défaut.',
          },
          {
            title: 'Clair et sombre',
            description:
              'Chaque page fonctionne dans les deux. Le lecteur choisit clair, sombre ou système dans l’en-tête, et son choix est retenu.',
          },
          {
            title: 'Quatre thèmes',
            description:
              'theme choisit l’un des quatre thèmes de nothing ui pour tout le site. L’aperçu change de thème sur place.',
          },
          {
            title: 'L’accueil',
            description:
              'Accroche, appareil, pièces, caractéristiques et sommaire, tout vient de docs.config.ts et est prérendu en HTML statique.',
          },
          {
            title: 'Un seul fichier de config',
            description:
              'docs.config.ts exporte un seul objet typé. Les lignes marquées sont celles que les commandes ont changées.',
          },
          {
            title: 'Encre choisie pour le contraste',
            description:
              'L’encre sur l’accent est claire ou sombre, celle qui contraste le plus. L’affichage donne le ratio WCAG atteint.',
          },
          {
            title: 'Markdown d’abord',
            description:
              'Les pages sont des fichiers Markdown ou MDX. Chaque composant de nothing ui fonctionne en MDX sans import.',
          },
          {
            title: 'Recherche et llms.txt',
            description:
              'Un index de recherche local généré depuis les pages rendues, sans service ni clé, plus llms.txt et un sitemap pour les agents.',
          },
        ]),
        specs: translate(specs, [
          { label: 'Thèmes' },
          { label: 'Projets dans le sélecteur' },
          { label: 'Dépendances' },
          { label: 'React' },
          { label: 'Node', value: `${nodeVersion} ou plus récent` },
          { label: 'Licence' },
        ]),
      },
    },
    es: {
      tagline:
        'Los sitios de documentación de cada proyecto getnothing, generados a partir de Markdown y prerenderizados como HTML estático.',
      seo: {
        title: 'nothing docs — sitios de documentación en Markdown',
        description:
          'Los sitios de documentación de cada proyecto getnothing: Markdown y MDX prerenderizados con nothing ui, con búsqueda, vistas previas de enlaces y llms.txt.',
      },
      nav: translate(nav, [{ label: 'Documentación' }, { label: 'Versiones' }]),
      home: {
        actions: translate(actions, [{ label: 'Empezar' }, { label: 'Configuración' }]),
        features: translate(features, [
          {
            title: 'Acento',
            description:
              'accent es el color del frontal del proyecto, cualquier valor hexadecimal: el dispositivo, la línea de la cabecera y la tecla principal. Cada proyecto tiene el suyo por defecto.',
          },
          {
            title: 'Claro y oscuro',
            description:
              'Cada página funciona en ambos. Quien lee elige claro, oscuro o sistema en la cabecera, y la elección se guarda.',
          },
          {
            title: 'Cuatro temas',
            description:
              'theme elige uno de los cuatro temas de nothing ui para todo el sitio. La vista previa cambia de tema al momento.',
          },
          {
            title: 'El inicio',
            description:
              'Portada, dispositivo, piezas, especificaciones y contenidos, todo sale de docs.config.ts y se prerenderiza como HTML estático.',
          },
          {
            title: 'Un solo archivo de configuración',
            description:
              'docs.config.ts exporta un solo objeto tipado. Las líneas marcadas son las que cambiaron los controles.',
          },
          {
            title: 'Tinta elegida por contraste',
            description:
              'La tinta sobre el acento es clara u oscura, la que más contraste. La lectura muestra la relación WCAG que alcanza.',
          },
          {
            title: 'Markdown primero',
            description:
              'Las páginas son archivos Markdown o MDX. Todos los componentes de nothing ui funcionan en MDX sin import.',
          },
          {
            title: 'Búsqueda y llms.txt',
            description:
              'Un índice de búsqueda local creado a partir de las páginas renderizadas, sin servicio ni clave, además de llms.txt y un sitemap para agentes.',
          },
        ]),
        specs: translate(specs, [
          { label: 'Temas' },
          { label: 'Proyectos en el selector' },
          { label: 'Dependencias' },
          { label: 'React' },
          { label: 'Node', value: `${nodeVersion} o posterior` },
          { label: 'Licencia' },
        ]),
      },
    },
  },
} satisfies DocsConfig;
