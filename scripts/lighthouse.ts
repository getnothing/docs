#!/usr/bin/env node
// Lighthouse gate of a built site: each page is audited as a phone on a slow 4G link (Lighthouse's mobile default).
// Used by this repository's browser tests and by the Pages workflow of every site (getnothing/config
// package-pages.yml). Every number of the gate is in `THRESHOLDS`, and only there:
//
// - hard gates on the median score of each category: SEO, Accessibility, Best Practices and a Performance floor;
// - budgets that do not depend on the machine's CPU, per page: layout shift, bytes transferred, JavaScript bytes;
// - the Performance target, with LCP and TBT, is reported (job summary) but does not fail: Lighthouse simulates a slow
//   phone by multiplying the host's CPU time, so these follow a shared CI runner's load.
//
//   node scripts/lighthouse.ts --dir dist/site [--base /] [--pages /,/getting-started/ | auto] [--runs 3] [--project ui]
//   node scripts/lighthouse.ts --thresholds    # prints THRESHOLDS as JSON
//
// `--pages auto` audits the first three pages of the site's sitemap.xml (the home first). Under GitHub Actions the
// report is also written to the job summary.
import { appendFileSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import * as chromeLauncher from 'chrome-launcher';
import lighthouse, { type Result } from 'lighthouse';
import { chromium } from 'playwright';

import { normalizeBase } from '../src/url.ts';
import { serveStatic } from '../test/static-server.ts';

const CATEGORIES = ['seo', 'accessibility', 'best-practices', 'performance'] as const;
type Category = (typeof CATEGORIES)[number];

const KB = 1024;

interface ByteBudget {
  /** Bytes transferred to load the page, gzipped as GitHub Pages serves them (Lighthouse's `total-byte-weight`). */
  total: number;
  /** JavaScript bytes transferred. */
  script: number;
}

/** `measured` KiB plus 10 %, in bytes. */
const withMargin = (total: number, script: number): ByteBudget => ({
  total: Math.ceil(total * 1.1) * KB,
  script: Math.ceil(script * 1.1) * KB,
});

/**
 * The gate. Byte budgets are each site's heaviest page among the three the Pages workflow audits, measured on
 * 2026-12-11 (docs 0.4.0, mobile, first visit), plus 10 %. Storybook's pages run real stories in an iframe: its own.
 */
export const THRESHOLDS = {
  /** Minimum median score of each category, 0 to 100: below one, the run fails. */
  scores: { seo: 100, accessibility: 100, 'best-practices': 95, performance: 90 },
  /** Maximum Cumulative Layout Shift of a page, in the median run. */
  cls: 0.1,
  /** Maximum bytes of a page of each site (`--project`); `default` for any other site. */
  bytes: {
    ui: withMargin(475, 144),
    icons: withMargin(533, 195),
    cli: withMargin(462, 135),
    mcp: withMargin(463, 135),
    config: withMargin(464, 136),
    docs: withMargin(469, 138),
    storybook: withMargin(1089, 727),
    website: withMargin(453, 126),
    default: withMargin(533, 195),
  },
  /** Reported against, never failing: the Performance score the sites aim for. */
  target: { performance: 95 },
} as const satisfies {
  scores: Record<Category, number>;
  cls: number;
  bytes: Record<string, ByteBudget>;
  target: { performance: number };
};

/** The byte budget of a site's pages. */
export function byteBudget(project: string | undefined): ByteBudget {
  const { bytes } = THRESHOLDS;
  return Object.entries(bytes).find(([key]) => key === project)?.[1] ?? bytes.default;
}

export interface PageMetrics {
  cls: number;
  totalBytes: number;
  scriptBytes: number;
  /** Largest Contentful Paint and Total Blocking Time, in ms: reported only. */
  lcp: number;
  tbt: number;
}

export interface PageReport {
  page: string;
  /** Median score of each category over the runs, 0 to 100. */
  scores: Record<Category, number>;
  /** Measured in the median run (the run whose Performance score is the median). */
  metrics: PageMetrics;
  /** What fails the gate: categories below their score, budgets exceeded, and the audits that cost the points. */
  failures: string[];
}

export interface AuditOptions {
  /** The built site. */
  dir: string;
  /** Its base path (default `/`). */
  base?: string;
  /** Paths under the base (default the home). */
  pages?: string[];
  /** Runs per page; the median counts (default 1). */
  runs?: number;
  /** The site's project id, for its byte budget (`THRESHOLDS.bytes`). */
  project?: string;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
};

const categoryScore = (lhr: Result, category: Category) => Math.round((lhr.categories[category]?.score ?? 0) * 100);

/** The run whose Performance score is the median: its audits explain the median scores. */
export function medianRun(runs: Result[]): Result {
  const sorted = [...runs].sort((a, b) => categoryScore(a, 'performance') - categoryScore(b, 'performance'));
  const run = sorted[Math.floor(sorted.length / 2)];
  if (!run) throw new Error('no Lighthouse run');
  return run;
}

/** CLS, bytes, JavaScript bytes, LCP and TBT of a run. */
export function metrics(lhr: Result): PageMetrics {
  const numeric = (id: string) => lhr.audits[id]?.numericValue ?? 0;
  const details = lhr.audits['resource-summary']?.details;
  const items: unknown = details && 'items' in details ? details.items : [];
  const list: unknown[] = Array.isArray(items) ? items : [];
  const script = list.find(
    (item): item is { resourceType: 'script'; transferSize: number } =>
      typeof item === 'object' &&
      item !== null &&
      'resourceType' in item &&
      item.resourceType === 'script' &&
      'transferSize' in item &&
      typeof item.transferSize === 'number',
  );
  return {
    cls: numeric('cumulative-layout-shift'),
    totalBytes: numeric('total-byte-weight'),
    scriptBytes: script?.transferSize ?? 0,
    lcp: numeric('largest-contentful-paint'),
    tbt: numeric('total-blocking-time'),
  };
}

/** What fails the gate in a page's report: scores under their floor, budgets exceeded. */
export function gateFailures(
  scores: Record<Category, number>,
  measured: PageMetrics,
  budget: ByteBudget = THRESHOLDS.bytes.default,
): string[] {
  const { cls } = THRESHOLDS;
  return [
    ...CATEGORIES.filter((category) => scores[category] < THRESHOLDS.scores[category]).map(
      (category) => `${category} ${scores[category]} < ${THRESHOLDS.scores[category]}`,
    ),
    ...(measured.cls > cls ? [`CLS ${measured.cls.toFixed(3)} > ${cls}`] : []),
    ...(measured.totalBytes > budget.total ? [`total bytes ${kib(measured.totalBytes)} > ${kib(budget.total)}`] : []),
    ...(measured.scriptBytes > budget.script
      ? [`JavaScript ${kib(measured.scriptBytes)} > ${kib(budget.script)}`]
      : []),
  ];
}

/** The audits that cost points in the categories below their floor, from the median run. */
function costlyAudits(lhr: Result, scores: Record<Category, number>): string[] {
  return CATEGORIES.filter((category) => scores[category] < THRESHOLDS.scores[category]).flatMap((category) =>
    (lhr.categories[category]?.auditRefs ?? [])
      .filter((ref) => ref.weight > 0 && (lhr.audits[ref.id]?.score ?? 1) < 1)
      .map((ref) => {
        const item = lhr.audits[ref.id];
        const value = item?.displayValue ? ` (${item.displayValue})` : '';
        return `  ${category}: ${ref.id}${value} — ${item?.title ?? ''}`;
      }),
  );
}

/** Serves the site, audits each page `runs` times in Chrome for Testing (from Playwright) and returns the medians. */
export async function audit(options: AuditOptions): Promise<PageReport[]> {
  const base = normalizeBase(options.base);
  const { url, server } = await serveStatic(resolve(options.dir), base);
  const chrome = await chromeLauncher.launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
  });
  const reports: PageReport[] = [];
  try {
    for (const page of options.pages ?? ['/']) {
      const runs: Result[] = [];
      for (let run = 0; run < (options.runs ?? 1); run += 1) {
        const result = await lighthouse(url + page.replace(/^\//, ''), {
          port: chrome.port,
          output: 'json',
          logLevel: 'error',
          onlyCategories: [...CATEGORIES],
        });
        if (!result) throw new Error(`Lighthouse returned nothing for ${page}`);
        runs.push(result.lhr);
      }
      const score = (category: Category) => median(runs.map((lhr) => categoryScore(lhr, category)));
      const scores: Record<Category, number> = {
        seo: score('seo'),
        accessibility: score('accessibility'),
        'best-practices': score('best-practices'),
        performance: score('performance'),
      };
      const middle = medianRun(runs);
      const measured = metrics(middle);
      const gate = gateFailures(scores, measured, byteBudget(options.project));
      reports.push({
        page,
        scores,
        metrics: measured,
        failures: gate.length > 0 ? [...gate, ...costlyAudits(middle, scores)] : [],
      });
    }
  } finally {
    chrome.kill();
    await new Promise((done) => server.close(done));
  }
  return reports;
}

/** The first `count` pages of a built site's sitemap, as paths under its base. */
export function sitemapPages(dir: string, base: string, count = 3): string[] {
  const xml = readFileSync(join(dir, 'sitemap.xml'), 'utf8');
  const prefix = normalizeBase(base);
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((match) => new URL(match[1] ?? '/').pathname)
    .map((path) => (path.startsWith(prefix) ? `/${path.slice(prefix.length)}` : path))
    .slice(0, count);
}

/** The pages that fail the gate. */
export function belowThresholds(reports: PageReport[]): PageReport[] {
  return reports.filter((report) => report.failures.length > 0);
}

const kib = (bytes: number) => `${Math.round(bytes / KB)} KiB`;
const ms = (value: number) => `${Math.round(value)} ms`;

/** A Markdown table of the scores and measures, for logs, pull requests and the job summary. */
export function table(reports: PageReport[], project?: string): string {
  const { scores, cls, target } = THRESHOLDS;
  const budget = byteBudget(project);
  const performance = (value: number) => (value < target.performance ? `${value} ⚠` : String(value));
  return [
    '| Page | SEO | Accessibility | Best Practices | Performance | CLS | Bytes | JavaScript | LCP | TBT |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...reports
      .map(({ page, scores: score, metrics: m }) =>
        [
          page,
          score.seo,
          score.accessibility,
          score['best-practices'],
          performance(score.performance),
          m.cls.toFixed(3),
          kib(m.totalBytes),
          kib(m.scriptBytes),
          ms(m.lcp),
          ms(m.tbt),
        ].join(' | '),
      )
      .map((row) => `| ${row} |`),
    '',
    `Gate: SEO ≥ ${scores.seo}, Accessibility ≥ ${scores.accessibility}, Best Practices ≥ ${scores['best-practices']}, ` +
      `Performance ≥ ${scores.performance}; per page CLS ≤ ${cls}, bytes ≤ ${kib(budget.total)}, ` +
      `JavaScript ≤ ${kib(budget.script)}. Target, reported only: Performance ${target.performance} ` +
      `(⚠ below it), with LCP and TBT.`,
  ].join('\n');
}

async function main() {
  const { values } = parseArgs({
    options: {
      dir: { type: 'string', default: 'dist/site' },
      base: { type: 'string', default: '/' },
      pages: { type: 'string', default: '/' },
      runs: { type: 'string', default: '1' },
      project: { type: 'string' },
      thresholds: { type: 'boolean', default: false },
    },
  });
  if (values.thresholds) {
    console.log(JSON.stringify(THRESHOLDS, null, 2));
    return;
  }
  const pages =
    values.pages === 'auto'
      ? sitemapPages(values.dir, values.base)
      : values.pages.split(',').map((page) => page.trim());
  const reports = await audit({
    dir: values.dir,
    base: values.base,
    pages,
    runs: Number(values.runs),
    project: values.project,
  });
  const report = table(reports, values.project);
  console.log(report);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Lighthouse (mobile, median of ${values.runs})\n\n${report}\n`);
  }
  const failed = belowThresholds(reports);
  for (const entry of failed) {
    console.error(`\n${entry.page} fails the gate:\n${entry.failures.map((line) => `  ${line}`).join('\n')}`);
  }
  if (failed.length > 0) process.exitCode = 1;
}

if (import.meta.main) await main();
