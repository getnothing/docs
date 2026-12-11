import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { contrastRatio, readableOn } from './color.ts';
import type { ProjectId } from './config/types.ts';
import { findMonorepoRoot, readProjectVersions } from './project-versions.ts';
import { PROJECT_ACCENTS, PROJECTS, projectDescription, projectHref } from './projects.ts';

const IDS: ProjectId[] = [
  'ui',
  'icons',
  'charts',
  'config',
  'cli',
  'mcp',
  'storybook',
  'docs',
  'skills',
  'readme',
  'website',
  'boilerplate',
  'monorepo',
];

function monorepo(): string {
  const root = mkdtempSync(join(tmpdir(), 'nothing-docs-mono-'));
  writeFileSync(join(root, 'pnpm-workspace.yaml'), 'packages: []\n');
  writeFileSync(join(root, '.gitmodules'), '');
  return root;
}

function pkg(root: string, path: string, version: string) {
  mkdirSync(join(root, path), { recursive: true });
  writeFileSync(join(root, path, 'package.json'), JSON.stringify({ version }));
}

describe('PROJECTS', () => {
  test('lists every project exactly once', () => {
    expect(PROJECTS.map((project) => project.id).sort()).toEqual([...IDS].sort());
  });

  test('site URLs are absolute and end with a slash', () => {
    for (const project of PROJECTS) {
      if (project.site) expect(project.site).toMatch(/^https:\/\/.+\/$/);
    }
  });

  test('sites live on getnothing.dev, the org landing at the apex', () => {
    const sites = Object.fromEntries(PROJECTS.map((project) => [project.id, project.site]));
    expect(sites.website).toBe('https://getnothing.dev/');
    expect(sites.ui).toBe('https://ui.getnothing.dev/');
    expect(sites.storybook).toBe('https://storybook.getnothing.dev/');
    expect(sites.skills).toBeNull();
  });

  test('every project links its repository', () => {
    for (const project of PROJECTS) expect(project.repo).toBe(`https://github.com/getnothing/${project.id}`);
  });

  test('fills the icon count into descriptions', () => {
    const icons = PROJECTS.find((project) => project.id === 'icons');
    expect(icons && projectDescription(icons, 1512)).toMatch(/^1,512 icons/);
  });

  test('describes every project in French and Spanish, the icon count formatted for the language', () => {
    for (const project of PROJECTS) {
      expect(project.translations.fr, project.id).toBeTruthy();
      expect(project.translations.es, project.id).toBeTruthy();
    }
    const icons = PROJECTS.find((project) => project.id === 'icons');
    expect(icons && projectDescription(icons, 1512, 'fr-FR', 'fr')).toMatch(/^1\u202f512 icônes/);
    expect(icons && projectDescription(icons, 1512, 'es-ES', 'es')).toMatch(/^1512 iconos/);
  });

  test("links a project's site in the reader's language, its repository when it has no site", () => {
    const ui = PROJECTS.find((project) => project.id === 'ui');
    const skills = PROJECTS.find((project) => project.id === 'skills');
    expect(ui && projectHref(ui, 'en')).toBe('https://ui.getnothing.dev/');
    expect(ui && projectHref(ui, 'fr')).toBe('https://ui.getnothing.dev/fr/');
    expect(skills && projectHref(skills, 'es')).toBe('https://github.com/getnothing/skills');
  });

  test('every project with a site in French and Spanish has its description in both', () => {
    for (const project of PROJECTS.filter((entry) => entry.siteLocales.length > 1)) {
      expect(Object.keys(project.translations).sort(), project.id).toEqual(['es', 'fr']);
    }
  });

  test('a project with a site but no translation links to its English site', () => {
    const untranslated = { ...PROJECTS.find((project) => project.id === 'ui')!, siteLocales: ['en' as const] };
    expect(projectHref(untranslated, 'fr')).toBe('https://ui.getnothing.dev/');
  });
});

describe('PROJECT_ACCENTS', () => {
  test("every project's colour carries text at WCAG AA with its ink", () => {
    for (const project of PROJECTS) {
      const accent = PROJECT_ACCENTS[project.id];
      expect(contrastRatio(accent, readableOn(accent)), project.id).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('readProjectVersions', () => {
  test('reads each project version from the monorepo checkout', async () => {
    const root = monorepo();
    pkg(root, 'packages/ui', '0.11.0');
    pkg(root, 'packages/config/typescript', '0.1.0');
    await expect(readProjectVersions(root)).resolves.toEqual({ ui: '0.11.0', config: '0.1.0' });
  });

  test('skips unreleased 0.0.0 packages and missing projects', async () => {
    const root = monorepo();
    pkg(root, 'packages/docs', '0.0.0');
    await expect(readProjectVersions(root)).resolves.toEqual({});
  });

  test('returns nothing without a monorepo', async () => {
    await expect(readProjectVersions(null)).resolves.toEqual({});
  });
});

describe('findMonorepoRoot', () => {
  test('finds the nearest ancestor with a workspace and submodules', () => {
    const root = monorepo();
    mkdirSync(join(root, 'packages', 'ui', 'docs'), { recursive: true });
    expect(findMonorepoRoot(join(root, 'packages', 'ui', 'docs'))).toBe(root);
  });

  test('returns null outside a monorepo', () => {
    expect(findMonorepoRoot(mkdtempSync(join(tmpdir(), 'nothing-docs-none-')))).toBeNull();
  });
});
