import { existsSync, realpathSync, statSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { readableOn } from '../color.ts';
import { PROJECT_ACCENTS, projectOrigin } from '../projects.ts';
import { normalizeBase } from '../url.ts';
import type { DocsConfig, ResolvedConfig } from './types.ts';

/** A problem with a site's configuration or content: the message names the file or value at fault. */
export class ConfigError extends Error {
  override name = 'ConfigError';
}

function existingFile(root: string, path: string, what: string): string {
  const file = resolve(root, path);
  if (!existsSync(file) || !statSync(file).isFile()) throw new ConfigError(`${what} not found: ${path} (${file})`);
  return file;
}

async function readVersion(root: string, version: DocsConfig['version']): Promise<string | null> {
  if (version === undefined) return null;
  if (typeof version === 'string') return version;
  const file = existingFile(root, version.from, 'version file');
  const parsed: unknown = JSON.parse(await readFile(file, 'utf8'));
  const value = typeof parsed === 'object' && parsed !== null && 'version' in parsed ? parsed.version : undefined;
  if (typeof value !== 'string') throw new ConfigError(`${version.from} has no "version" string`);
  return value;
}

/** Validates a config against the repository at `root` and fills in every default. */
export async function resolveConfig(
  rootPath: string,
  config: DocsConfig,
  env: { PAGES_BASE_PATH?: string } = process.env,
): Promise<ResolvedConfig> {
  // Vite reports files by their real path: a symlinked root (macOS /var → /private/var) must match it.
  const root = existsSync(rootPath) ? realpathSync(resolve(rootPath)) : resolve(rootPath);
  if (!/^[\w.-]+\/[\w.-]+$/.test(config.repo)) {
    throw new ConfigError(`repo must be "owner/name", got "${config.repo}"`);
  }

  let contentDir: string | null = null;
  if (config.contentDir !== false) {
    const path = config.contentDir ?? 'docs';
    contentDir = resolve(root, path);
    if (!existsSync(contentDir) || !statSync(contentDir).isDirectory()) {
      throw new ConfigError(
        `contentDir not found: ${path} (${contentDir}); use contentDir: false for a home-only site`,
      );
    }
  }

  const home = config.home === false ? null : (config.home ?? {});
  if (home === null && contentDir === null) {
    throw new ConfigError('a site needs a home or content: contentDir and home cannot both be false');
  }

  const accent = config.accent ?? PROJECT_ACCENTS[config.project];
  return {
    root,
    base: normalizeBase(env.PAGES_BASE_PATH),
    project: config.project,
    title: config.title,
    tagline: config.tagline,
    repo: config.repo,
    repoUrl: `https://github.com/${config.repo}`,
    version: await readVersion(root, config.version),
    theme: config.theme ?? 'site',
    accent,
    accentForeground: readableOn(accent),
    css: config.css === undefined ? null : existingFile(root, config.css, 'css'),
    contentDir,
    home,
    nav: config.nav ?? [],
    sidebar: config.sidebar ?? 'auto',
    changelog: config.changelog === undefined ? null : existingFile(root, config.changelog, 'changelog'),
    pages: config.pages ?? null,
    static: (config.static ?? []).map((entry) => ({ from: resolve(root, entry.from), to: entry.to })),
    llms: config.llms ?? true,
    editBranch: config.editBranch ?? 'main',
    siteUrl: (config.siteUrl ?? projectOrigin(config.project)).replace(/\/+$/, ''),
  };
}
