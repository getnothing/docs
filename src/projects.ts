import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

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
  site: hasSite ? `https://getnothing.github.io/${id}/` : null,
  repo: `https://github.com/getnothing/${id}`,
  path,
});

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
    'development',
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
    'development',
    null,
    false,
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
export function projectDescription(entry: Project, iconCount: number): string {
  return entry.description.replaceAll('{icons}', iconCount.toLocaleString('en-US'));
}

/** Nearest ancestor of `from` that is the monorepo checkout (a pnpm workspace with submodules), or `null`. */
export function findMonorepoRoot(from: string): string | null {
  let dir = from;
  for (;;) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml')) && existsSync(join(dir, '.gitmodules'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

/** Released versions of the projects present in the monorepo checkout; unreleased `0.0.0` and absent ones are left out. */
export async function readProjectVersions(monorepoRoot: string | null): Promise<Partial<Record<ProjectId, string>>> {
  if (monorepoRoot === null) return {};
  const versions: Partial<Record<ProjectId, string>> = {};
  for (const entry of PROJECTS) {
    if (!entry.path) continue;
    const file = join(monorepoRoot, entry.path, 'package.json');
    if (!existsSync(file)) continue;
    const parsed: unknown = JSON.parse(await readFile(file, 'utf8'));
    const version = typeof parsed === 'object' && parsed !== null && 'version' in parsed ? parsed.version : undefined;
    if (typeof version === 'string' && version !== '0.0.0') versions[entry.id] = version;
  }
  return versions;
}
