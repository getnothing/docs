// The icons catalog (getnothing/icons, docs/site/_catalog.tsx) is the most stateful page built with this package:
// search, styles, batches loaded on scroll, popovers with copy actions. icons cannot depend on ui, so its browser
// regression test lives here and runs whenever the monorepo has icons checked out and built (as in CI).
import { existsSync, mkdtempSync, statSync } from 'node:fs';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { chromium, type Browser } from 'playwright';

import { build } from '../src/node/build.ts';
import { serveStatic } from './static-server.ts';

/** CI runners hydrate and load icon chunks more slowly than the 1 s default of `expect.poll`. */
const SLOW = { timeout: 20_000 };
const ICONS = join(import.meta.dirname, '../../icons');
const available = existsSync(join(ICONS, 'docs.config.ts')) && existsSync(join(ICONS, 'dist/metadata.json'));

describe.runIf(available)('icons catalog', () => {
  let browser: Browser;
  let server: Server;
  let site: string;
  let html: string;

  beforeAll(async () => {
    const out = mkdtempSync(join(tmpdir(), 'nd-icons-'));
    const { outDir } = await build({ root: ICONS, out, env: { PAGES_BASE_PATH: '/icons' } });
    html = join(outDir, 'catalog/index.html');
    ({ url: site, server } = await serveStatic(outDir, '/icons/'));
    browser = await chromium.launch();
  }, 300_000);

  afterAll(async () => {
    await browser?.close();
    await new Promise((resolve) => server?.close(resolve));
  });

  async function catalog() {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      permissions: ['clipboard-read', 'clipboard-write'],
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(`${site}catalog/`, { waitUntil: 'networkidle' });
    // The count is the catalog's own role="status" (the shell may have others).
    return { page, errors, status: page.locator('.site-catalog-count[role="status"]') };
  }

  test('prerenders the first 96 icons in under 300 KB', () => {
    expect(statSync(html).size).toBeLessThan(300_000);
  });

  test('announces the count, searches names and tags, and loads the next batch on scroll', async () => {
    const { page, errors, status } = await catalog();
    await expect.poll(() => status.textContent(), SLOW).toMatch(/^[\d,]+ icons$/);
    expect(await page.locator('.site-icon').count()).toBe(96);
    await page.locator('.site-catalog-more').scrollIntoViewIfNeeded();
    await expect.poll(() => page.locator('.site-icon').count(), SLOW).toBe(192);
    await page.getByRole('searchbox', { name: 'Search' }).fill('acorn');
    await expect.poll(() => status.textContent(), SLOW).toBe('1 icon');
    expect(await page.locator('.site-icon').count()).toBe(1);
    expect(errors).toEqual([]);
    await page.context().close();
  });

  test('switches styles and copies the name, the JSX and the SVG of an icon', async () => {
    const { page, errors } = await catalog();
    await page.getByRole('searchbox', { name: 'Search' }).fill('acorn');
    await page.getByRole('tab', { name: 'Bold' }).click();
    const trigger = page.getByRole('button', { name: 'acorn, bold' });
    await trigger.click();
    const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
    await page.getByRole('button', { name: 'Copy name' }).click();
    await expect.poll(clipboard, SLOW).toBe('acorn');
    await page.getByRole('button', { name: 'Copy JSX' }).click();
    await expect.poll(clipboard, SLOW).toBe('<AcornIcon variant="bold" />');
    await page.getByRole('button', { name: 'Copy SVG' }).click();
    await expect.poll(clipboard, SLOW).toMatch(/^<svg[^>]*data-variant="bold"/);
    await page.keyboard.press('Escape');
    await expect.poll(() => trigger.evaluate((element) => element === document.activeElement), SLOW).toBe(true);
    expect(errors).toEqual([]);
    await page.context().close();
  });
});
