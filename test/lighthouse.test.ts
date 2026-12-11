import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { audit, belowThresholds, table, type PageReport } from '../scripts/lighthouse.ts';
import { build } from '../src/node/build.ts';

// The example site is this package's own: the home runs a live demo, the docs are real pages.
const PAGES = ['/', '/getting-started/', '/configuration/'];

let reports: PageReport[];

beforeAll(async () => {
  const out = mkdtempSync(join(tmpdir(), 'nd-lighthouse-'));
  // Vitest sets NODE_ENV=test, under which Vite bundles React's development build: measure what ships.
  const nodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  let outDir: string;
  try {
    ({ outDir } = await build({ root: join(import.meta.dirname, '..'), out, env: {} }));
  } finally {
    if (nodeEnv === undefined) Reflect.deleteProperty(process.env, 'NODE_ENV');
    else process.env.NODE_ENV = nodeEnv;
  }
  reports = await audit({
    dir: outDir,
    pages: PAGES,
    runs: Number(process.env.LIGHTHOUSE_RUNS ?? 3),
    project: 'docs',
  });
  process.stdout.write(`${table(reports, 'docs')}\n`);
}, 600_000);

test('every page passes the Lighthouse gate (THRESHOLDS) on a phone', () => {
  const failed = belowThresholds(reports);
  expect(failed.map(({ page, scores, metrics, failures }) => ({ page, scores, metrics, failures }))).toEqual([]);
});
