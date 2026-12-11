// Pure data: imported by the browser bundle (project switcher), so no Node APIs here.
import type { ProjectId } from './config/types.ts';

export type ProjectStatus = 'live' | 'development' | 'planned';

export interface Project {
  id: ProjectId;
  name: string;
  group: 'Libraries' | 'Tools' | 'Apps';
  /** May contain `{icons}`, replaced by the icon count: use `projectDescription`. */
  description: string;
  status: ProjectStatus;
  /** Documentation site, or `null` when the project has none yet. */
  site: string | null;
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

const project = (
  id: ProjectId,
  name: string,
  group: Project['group'],
  status: ProjectStatus,
  path: string | null,
  hasSite: boolean,
  description: string,
): Project => ({
  id,
  name,
  group,
  description,
  status,
  site: hasSite ? `${projectOrigin(id)}/` : null,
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
  ),
  project(
    'icons',
    'nothing icons',
    'Libraries',
    'live',
    'packages/icons',
    true,
    '{icons} icons in six styles, as tree-shakable React components that render on the server. One provider sets the style for a whole app.',
  ),
  project(
    'charts',
    'nothing charts',
    'Libraries',
    'development',
    'packages/charts',
    true,
    'Accessible charts for nothing ui on our own SVG: server-rendered sparklines, patterns so colour is never the only cue, keyboard data points and a data table.',
  ),
  project(
    'config',
    'nothing config',
    'Libraries',
    'live',
    'packages/config/typescript',
    true,
    'Shared TypeScript presets, oxlint and oxfmt rules, and the reusable CI, release and Pages workflows every repository runs.',
  ),
  project(
    'cli',
    'nothing cli',
    'Tools',
    'live',
    'packages/cli',
    true,
    'The `nothing` command: add components to your project as source you own, apply a theme from one file, and update components without losing local edits.',
  ),
  project(
    'mcp',
    'nothing mcp',
    'Tools',
    'live',
    'packages/mcp',
    true,
    'A read-only MCP server that lets coding agents search components, read their API, examples and sources, and look up themes, tokens and icons.',
  ),
  project(
    'docs',
    'nothing docs',
    'Tools',
    'live',
    'packages/docs',
    true,
    'Documentation sites for every getnothing project: Markdown and MDX prerendered with nothing ui and nothing icons, deployed to GitHub Pages.',
  ),
  project(
    'skills',
    'getnothing skills',
    'Tools',
    'live',
    null,
    false,
    'Agent skills used across the getnothing projects, installable in Claude Code, Codex, Cursor and other agents with one command.',
  ),
  project(
    'readme',
    'getnothing readme',
    'Tools',
    'live',
    null,
    false,
    'One README structure for every getnothing project: a template, a guide and a checker.',
  ),
  project(
    'monorepo',
    'Monorepo',
    'Tools',
    'live',
    null,
    false,
    'The development workspace: every project as a git submodule, linked together by pnpm and Turborepo.',
  ),
  project(
    'storybook',
    'nothing storybook',
    'Apps',
    'live',
    null,
    true,
    'The living catalogue of nothing ui: every component story, with theme, mode, density and icon-style switchers. Every story is also an accessibility test.',
  ),
  project(
    'website',
    'getnothing website',
    'Apps',
    'live',
    null,
    true,
    'The getnothing org landing: what getnothing is and every project it ships.',
  ),
  project(
    'boilerplate',
    'nothing boilerplate',
    'Apps',
    'development',
    null,
    false,
    'A starter app with nothing ui, nothing icons and nothing config already wired together, so day one is spent on the product.',
  ),
];

/** The description with `{icons}` replaced by the formatted icon count. */
export function projectDescription(entry: Project, iconCount: number, locale = 'en-US'): string {
  return entry.description.replaceAll('{icons}', new Intl.NumberFormat(locale).format(iconCount));
}
