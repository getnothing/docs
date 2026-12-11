// Pure data: imported by the browser bundle (project switcher), so no Node APIs here.
import type { Locale, ProjectId } from './config/types.ts';

export type ProjectStatus = 'live' | 'development' | 'planned';

export interface Project {
  id: ProjectId;
  name: string;
  group: 'Libraries' | 'Tools' | 'Apps';
  /** May contain `{icons}`, replaced by the icon count: use `projectDescription`. */
  description: string;
  /** The description in the other languages; English where one is missing. */
  translations: Partial<Record<Locale, string>>;
  status: ProjectStatus;
  /** Documentation site, or `null` when the project has none yet. */
  site: string | null;
  /** The languages the site is served in, English first: link to it with `projectHref`. */
  siteLocales: Locale[];
  repo: string;
  /** Directory in the monorepo whose package.json carries the project's version. */
  path: string | null;
}

/** The domain every getnothing site is served under. */
export const DOMAIN = 'getnothing.dev';

/**
 * A project's site origin, without a trailing slash: the org landing (`website`) at the apex, every other project on
 * its own subdomain (`https://ui.getnothing.dev`).
 */
export function projectOrigin(id: ProjectId): string {
  return id === 'website' ? `https://${DOMAIN}` : `https://${id}.${DOMAIN}`;
}

/** Every getnothing site is written in these languages. */
const SITE_LOCALES: Locale[] = ['en', 'fr', 'es'];

const project = (
  id: ProjectId,
  name: string,
  group: Project['group'],
  status: ProjectStatus,
  path: string | null,
  hasSite: boolean,
  description: string,
  translations: Partial<Record<Locale, string>> = {},
): Project => ({
  id,
  name,
  group,
  description,
  translations,
  status,
  site: hasSite ? `${projectOrigin(id)}/` : null,
  // A project translated here has its site translated too; a new one links to its English site until it is.
  siteLocales: hasSite && Object.keys(translations).length > 0 ? SITE_LOCALES : ['en'],
  repo: `https://github.com/getnothing/${id}`,
  path,
});

/**
 * Each project's faceplate colour: the default `accent` of its site. One hue per project, so a reader always knows
 * which manual they are in.
 */
export const PROJECT_ACCENTS: Readonly<Record<ProjectId, string>> = {
  ui: '#2f4bd8',
  icons: '#f5c518',
  charts: '#a3e635',
  cli: '#ff6a1a',
  mcp: '#7b3fe4',
  config: '#3ddc97',
  docs: '#0f8b8d',
  storybook: '#ff4f8b',
  skills: '#c2410c',
  readme: '#64748b',
  website: '#e5402a',
  boilerplate: '#0ea5e9',
  monorepo: '#374151',
};

/** Every getnothing project, in the order the switcher and the org landing show them. */
export const PROJECTS: readonly Project[] = [
  project(
    'ui',
    'nothing ui',
    'Libraries',
    'live',
    'packages/ui',
    true,
    'Accessible React 19 design system: headless primitives, styled components, and themes that are one CSS file of custom properties. Ships a component registry and `llms.txt` for agents.',
    {
      fr: 'Design system React 19 accessible : des primitives sans style, des composants stylés et des thèmes qui tiennent en un fichier CSS de propriétés personnalisées. Avec un registre de composants et `llms.txt` pour les agents.',
      es: 'Sistema de diseño accesible para React 19: primitivas sin estilos, componentes con estilo y temas que son un archivo CSS de propiedades personalizadas. Incluye un registro de componentes y `llms.txt` para agentes.',
    },
  ),
  project(
    'icons',
    'nothing icons',
    'Libraries',
    'live',
    'packages/icons',
    true,
    '{icons} icons in six styles, as tree-shakable React components that render on the server. One provider sets the style for a whole app.',
    {
      fr: '{icons} icônes en six styles, sous forme de composants React compatibles avec le tree-shaking et rendus côté serveur. Un seul provider fixe le style de toute une app.',
      es: '{icons} iconos en seis estilos, como componentes de React compatibles con tree-shaking que se renderizan en el servidor. Un solo provider fija el estilo de toda una app.',
    },
  ),
  project(
    'charts',
    'nothing charts',
    'Libraries',
    'development',
    'packages/charts',
    true,
    'Accessible charts for nothing ui on our own SVG: server-rendered sparklines, patterns so colour is never the only cue, keyboard data points and a data table.',
    {
      fr: 'Des graphiques accessibles pour nothing ui, en SVG maison : sparklines rendues côté serveur, motifs pour que la couleur ne soit jamais le seul repère, points de données au clavier et tableau de données.',
      es: 'Gráficos accesibles para nothing ui sobre nuestro propio SVG: sparklines renderizadas en el servidor, patrones para que el color nunca sea la única pista, puntos de datos con teclado y una tabla de datos.',
    },
  ),
  project(
    'config',
    'nothing config',
    'Libraries',
    'live',
    'packages/config/typescript',
    true,
    'Shared TypeScript presets, oxlint and oxfmt rules, and the reusable CI, release and Pages workflows every repository runs.',
    {
      fr: 'Les presets TypeScript partagés, les règles oxlint et oxfmt, et les workflows réutilisables de CI, de publication et de Pages que chaque dépôt exécute.',
      es: 'Presets de TypeScript compartidos, reglas de oxlint y oxfmt, y los workflows reutilizables de CI, publicación y Pages que ejecuta cada repositorio.',
    },
  ),
  project(
    'cli',
    'nothing cli',
    'Tools',
    'live',
    'packages/cli',
    true,
    'The `nothing` command: add components to your project as source you own, apply a theme from one file, and update components without losing local edits.',
    {
      fr: 'La commande `nothing` : ajoutez des composants à votre projet en code source qui vous appartient, appliquez un thème depuis un seul fichier et mettez à jour les composants sans perdre vos modifications locales.',
      es: 'El comando `nothing`: añade componentes a tu proyecto como código fuente que es tuyo, aplica un tema desde un solo archivo y actualiza los componentes sin perder tus cambios locales.',
    },
  ),
  project(
    'mcp',
    'nothing mcp',
    'Tools',
    'live',
    'packages/mcp',
    true,
    'A read-only MCP server that lets coding agents search components, read their API, examples and sources, and look up themes, tokens and icons.',
    {
      fr: 'Un serveur MCP en lecture seule qui permet aux agents de code de chercher des composants, de lire leur API, leurs exemples et leur code source, et de consulter thèmes, tokens et icônes.',
      es: 'Un servidor MCP de solo lectura que permite a los agentes de programación buscar componentes, leer su API, sus ejemplos y su código fuente, y consultar temas, tokens e iconos.',
    },
  ),
  project(
    'docs',
    'nothing docs',
    'Tools',
    'live',
    'packages/docs',
    true,
    'Documentation sites for every getnothing project: Markdown and MDX prerendered with nothing ui and nothing icons, deployed to GitHub Pages.',
    {
      fr: 'Les sites de documentation de chaque projet getnothing : du Markdown et du MDX prérendus avec nothing ui et nothing icons, déployés sur GitHub Pages.',
      es: 'Los sitios de documentación de cada proyecto getnothing: Markdown y MDX prerenderizados con nothing ui y nothing icons, desplegados en GitHub Pages.',
    },
  ),
  project(
    'skills',
    'getnothing skills',
    'Tools',
    'live',
    null,
    false,
    'Agent skills used across the getnothing projects, installable in Claude Code, Codex, Cursor and other agents with one command.',
    {
      fr: 'Les skills d’agent utilisés dans les projets getnothing, installables dans Claude Code, Codex, Cursor et d’autres agents en une commande.',
      es: 'Las skills de agente que usan los proyectos getnothing, instalables en Claude Code, Codex, Cursor y otros agentes con un solo comando.',
    },
  ),
  project(
    'readme',
    'getnothing readme',
    'Tools',
    'live',
    null,
    false,
    'One README structure for every getnothing project: a template, a guide and a checker.',
    {
      fr: 'Une seule structure de README pour chaque projet getnothing : un modèle, un guide et un vérificateur.',
      es: 'Una sola estructura de README para cada proyecto getnothing: una plantilla, una guía y un verificador.',
    },
  ),
  project(
    'monorepo',
    'Monorepo',
    'Tools',
    'live',
    null,
    false,
    'The development workspace: every project as a git submodule, linked together by pnpm and Turborepo.',
    {
      fr: 'L’espace de développement : chaque projet en sous-module git, reliés entre eux par pnpm et Turborepo.',
      es: 'El espacio de desarrollo: cada proyecto como submódulo de git, enlazados entre sí con pnpm y Turborepo.',
    },
  ),
  project(
    'storybook',
    'nothing storybook',
    'Apps',
    'live',
    null,
    true,
    'The living catalogue of nothing ui: every component story, with theme, mode, density and icon-style switchers. Every story is also an accessibility test.',
    {
      fr: 'Le catalogue vivant de nothing ui : chaque story de composant, avec des sélecteurs de thème, de mode, de densité et de style d’icônes. Chaque story est aussi un test d’accessibilité.',
      es: 'El catálogo vivo de nothing ui: cada story de componente, con selectores de tema, modo, densidad y estilo de iconos. Cada story es también un test de accesibilidad.',
    },
  ),
  project(
    'website',
    'getnothing website',
    'Apps',
    'live',
    null,
    true,
    'The getnothing org landing: what getnothing is and every project it ships.',
    {
      fr: 'La page d’accueil de l’organisation getnothing : ce qu’est getnothing et chacun des projets qu’il publie.',
      es: 'La página de inicio de la organización getnothing: qué es getnothing y cada proyecto que publica.',
    },
  ),
  project(
    'boilerplate',
    'nothing boilerplate',
    'Apps',
    'development',
    null,
    false,
    'A starter app with nothing ui, nothing icons and nothing config already wired together, so day one is spent on the product.',
    {
      fr: 'Une app de départ où nothing ui, nothing icons et nothing config sont déjà branchés, pour consacrer le premier jour au produit.',
      es: 'Una app de partida con nothing ui, nothing icons y nothing config ya conectados, para dedicar el primer día al producto.',
    },
  ),
];

/**
 * The description in `language` (English when it has none), with `{icons}` replaced by the icon count formatted for
 * `intl`, a BCP 47 tag.
 */
export function projectDescription(entry: Project, iconCount: number, intl = 'en-US', language: Locale = 'en'): string {
  const text = entry.translations[language] ?? entry.description;
  return text.replaceAll('{icons}', new Intl.NumberFormat(intl).format(iconCount));
}

/** Where a project's link leads for a reader of `language`: its site in that language when it has one, else its repository. */
export function projectHref(entry: Project, language: Locale): string {
  if (entry.site === null) return entry.repo;
  return language !== 'en' && entry.siteLocales.includes(language) ? `${entry.site}${language}/` : entry.site;
}
