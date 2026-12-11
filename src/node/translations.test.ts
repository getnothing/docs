import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { resolveConfig } from '../config/resolve.ts';
import type { DocsConfig } from '../config/types.ts';
import { formatReport, githubAnnotations, markdownSummary, translationReport, translations } from './translations.ts';

const git = (root: string, ...args: string[]) => execFileSync('git', args, { cwd: root, stdio: 'pipe' }).toString();

/** A repository with one commit per step, each dated a day after the previous one. */
function repository(steps: Array<Record<string, string>>): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'nothing-docs-i18n-')));
  git(root, 'init', '-q');
  git(root, 'config', 'user.email', 'docs@example.com');
  git(root, 'config', 'user.name', 'docs');
  steps.forEach((files, index) => {
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), content);
    }
    const date = `2026-12-0${String(index + 1)}T12:00:00Z`;
    execFileSync('git', ['add', '-A'], { cwd: root });
    execFileSync('git', ['commit', '-q', '-m', `step ${String(index + 1)}`], {
      cwd: root,
      env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
    });
  });
  return root;
}

const base: DocsConfig = {
  project: 'docs',
  title: 'Site',
  tagline: 'T',
  repo: 'getnothing/docs',
  locales: ['en', 'fr', 'es'],
  translations: { fr: { tagline: 'Le site.' } },
};

const steps: Array<Record<string, string>> = [
  {
    'docs/a.md': '# A\n',
    'docs/b.md': '# B\n',
    'docs/fr/a.md': '# A en français\n',
    'docs/fr/b.md': '# B en français\n',
  },
  { 'docs/a.md': '# A, updated\n' },
  { 'docs/fr/b.md': '# B en français, relu\n' },
];

describe('translationReport', () => {
  test('lists untranslated pages and translations older than their original', async () => {
    const root = repository(steps);
    const report = await translationReport(await resolveConfig(root, base, {}));
    expect(report.shallow).toBe(false);
    expect(report.locales).toEqual(['fr', 'es']);
    expect(report.issues).toEqual([
      expect.objectContaining({
        locale: 'fr',
        route: '/fr/a/',
        status: 'stale',
        source: 'docs/a.md',
        translation: 'docs/fr/a.md',
      }),
      { locale: 'es', route: '/es/', status: 'untranslated', source: null, translation: null },
      { locale: 'es', route: '/es/a/', status: 'untranslated', source: 'docs/a.md', translation: null },
      { locale: 'es', route: '/es/b/', status: 'untranslated', source: 'docs/b.md', translation: null },
    ]);
  });

  test("compares a generated page's edit files", async () => {
    const root = repository([
      { 'api.ts': 'export {};\n', 'api.fr.ts': 'export {};\n' },
      { 'api.ts': 'export const changed = true;\n' },
    ]);
    const config: DocsConfig = {
      ...base,
      contentDir: false,
      locales: ['en', 'fr'],
      pages: () => [
        { route: '/api/', title: 'API', module: 'api.tsx', editPath: 'api.ts' },
        { route: '/api/', locale: 'fr', title: 'API', module: 'api.tsx', editPath: 'api.fr.ts' },
      ],
    };
    const report = await translationReport(await resolveConfig(root, config, {}));
    expect(report.issues).toEqual([
      expect.objectContaining({ route: '/fr/api/', status: 'stale', source: 'api.ts', translation: 'api.fr.ts' }),
    ]);
  });

  test('a single-language site has nothing to report', async () => {
    const root = repository([{ 'docs/a.md': '# A\n' }]);
    const report = await translationReport(
      await resolveConfig(root, { ...base, locales: undefined, translations: undefined }, {}),
    );
    expect(report).toMatchObject({ locales: [], issues: [] });
    expect(formatReport(report)).toBe('Site: one language, nothing to translate.');
  });

  test('a shallow clone lists untranslated pages and says stale ones were not looked for', async () => {
    const origin = repository(steps);
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'nothing-docs-shallow-')));
    execFileSync('git', ['clone', '-q', '--depth', '1', `file://${origin}`, root]);
    const report = await translationReport(await resolveConfig(root, base, {}));
    expect(report.shallow).toBe(true);
    expect(report.issues.map((issue) => issue.status)).not.toContain('stale');
    expect(formatReport(report)).toMatch(/Shallow clone/);
  });
});

describe('the report', () => {
  const report = {
    title: 'Site',
    locales: ['fr' as const],
    shallow: false,
    issues: [
      {
        locale: 'fr' as const,
        route: '/fr/a/',
        status: 'stale' as const,
        source: 'docs/a.md',
        translation: 'docs/fr/a.md',
        sourceUpdated: '2026-12-02T12:00:00Z',
        translationUpdated: '2026-12-01T12:00:00Z',
      },
      {
        locale: 'fr' as const,
        route: '/fr/b/',
        status: 'untranslated' as const,
        source: 'docs/b.md',
        translation: null,
      },
    ],
  };

  test('reads as one block per language', () => {
    expect(formatReport(report)).toBe(
      [
        'Site: translations',
        '',
        'fr: 1 untranslated, 1 stale',
        `  stale         ${'/fr/a/'.padEnd(32)}  docs/fr/a.md (original changed 2026-12-02, translation 2026-12-01)`,
        `  untranslated  ${'/fr/b/'.padEnd(32)}  docs/b.md`,
      ].join('\n'),
    );
  });

  test('becomes one warning annotation per page under GitHub Actions', () => {
    expect(githubAnnotations(report)).toEqual([
      '::warning file=docs/fr/a.md,title=Stale translation::/fr/a/ is stale: docs/a.md changed after this translation',
      '::warning file=docs/b.md,title=Untranslated page::/fr/b/ is not translated into fr: the page shows the original',
    ]);
  });

  test('summarises as a Markdown table', () => {
    expect(markdownSummary(report)).toContain('| fr | `/fr/a/` | stale | `docs/fr/a.md` |');
  });
});

describe('nothing-docs i18n', () => {
  test('warns by default and fails with --strict, writing the step summary under GitHub Actions', async () => {
    const root = repository([{ ...steps[0], 'docs.config.ts': `export default ${JSON.stringify(base)};\n` }]);
    const summary = join(root, 'summary.md');
    writeFileSync(summary, '');
    const lines: string[] = [];
    const env = { GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: summary };
    expect(await translations({ root, env, log: (line) => lines.push(line) })).toBe(0);
    expect(lines.some((line) => line.startsWith('::warning file=docs/a.md'))).toBe(true);
    expect(readFileSync(summary, 'utf8')).toMatch(/### Translations of Site/);
    expect(await translations({ root, env: {}, strict: true, log: () => {} })).toBe(1);
  });
});
