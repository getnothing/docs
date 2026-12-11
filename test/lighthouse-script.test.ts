import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Result } from 'lighthouse';

import {
  belowThresholds,
  byteBudget,
  gateFailures,
  medianRun,
  sitemapPages,
  table,
  THRESHOLDS,
  type PageMetrics,
  type PageReport,
} from '../scripts/lighthouse.ts';

const budget = THRESHOLDS.bytes.default;
const within: PageMetrics = {
  cls: 0,
  totalBytes: budget.total - 1,
  scriptBytes: budget.script - 1,
  lcp: 2000,
  tbt: 100,
};
const perfect = { seo: 100, accessibility: 100, 'best-practices': 100, performance: 100 };

const report = (page: string, performance: number, metrics = within): PageReport => {
  const scores = { ...perfect, performance };
  return { page, scores, metrics, failures: gateFailures(scores, metrics) };
};

/** A Lighthouse result reduced to what `medianRun` reads. */
const run = (performance: number, id: string): Result =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a partial result is enough for the test
  ({ categories: { performance: { score: performance / 100 } }, lighthouseVersion: id }) as unknown as Result;

describe('lighthouse script', () => {
  test('auto picks the first pages of the sitemap, under the base', () => {
    const dir = mkdtempSync(join(tmpdir(), 'nd-lh-'));
    writeFileSync(
      join(dir, 'sitemap.xml'),
      ['/', '/a/', '/b/', '/c/'].map((path) => `<url><loc>https://x.dev/ui${path}</loc></url>`).join('\n'),
    );
    expect(sitemapPages(dir, '/ui')).toEqual(['/', '/a/', '/b/']);
  });

  test('a Performance score under the floor fails; between the floor and the target it is only flagged', () => {
    const floor = THRESHOLDS.scores.performance;
    const reports = [report('/', 100), report('/a/', floor), report('/b/', floor - 1)];
    expect(belowThresholds(reports).map((entry) => entry.page)).toEqual(['/b/']);
    const text = table(reports);
    expect(text).toContain(`| /a/ | 100 | 100 | 100 | ${floor} ⚠ |`);
    expect(text).toContain(`Performance ≥ ${floor}`);
  });

  test('budgets that do not depend on the CPU fail the page', () => {
    const { cls } = THRESHOLDS;
    expect(gateFailures(perfect, { ...within, cls: cls + 0.01 })).toEqual([`CLS ${(cls + 0.01).toFixed(3)} > ${cls}`]);
    expect(gateFailures(perfect, { ...within, totalBytes: budget.total + 1 })[0]).toMatch(/^total bytes/);
    expect(gateFailures(perfect, { ...within, scriptBytes: budget.script + 1 })[0]).toMatch(/^JavaScript/);
    expect(gateFailures(perfect, within)).toEqual([]);
  });

  test('each site has its byte budget; an unknown one gets the default', () => {
    expect(byteBudget('storybook').script).toBeGreaterThan(byteBudget('docs').script);
    expect(byteBudget('nope')).toEqual(THRESHOLDS.bytes.default);
    expect(byteBudget(undefined)).toEqual(THRESHOLDS.bytes.default);
    const storybookPage = { ...within, totalBytes: byteBudget('storybook').total - 1 };
    expect(gateFailures(perfect, storybookPage, byteBudget('storybook'))).toEqual([]);
    expect(gateFailures(perfect, storybookPage)).not.toEqual([]);
  });

  test('failures and measures come from the run whose Performance score is the median', () => {
    expect(medianRun([run(97, 'a'), run(88, 'b'), run(93, 'c')]).lighthouseVersion).toBe('c');
  });
});
