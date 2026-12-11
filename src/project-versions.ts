import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { ProjectId } from './config/types.ts';
import { PROJECTS } from './projects.ts';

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
