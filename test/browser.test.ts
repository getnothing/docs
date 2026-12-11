import { mkdtempSync } from 'node:fs';
import type { Server } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { chromium, type Browser, type Page } from 'playwright';

import { build } from '../src/node/build.ts';
import { serveStatic } from './static-server.ts';

interface AxeResult {
  violations: Array<{ id: string; nodes: Array<{ target: string[] }> }>;
}

declare global {
  interface Window {
    axe: { run(context: Document, options: object): Promise<AxeResult> };
  }
}

// Project sites reuse these tests: DOCS_SITE_DIR is a built site, DOCS_SITE_BASE its base path.
const PAGES = (process.env.DOCS_SITE_PAGES ?? '/,/getting-started/').split(',');
// A word the site's search finds.
const QUERY = process.env.DOCS_SITE_QUERY ?? 'setup';
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'];
const axeSource = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

let browser: Browser;
let server: Server;
let site: string;
let fixture = false;

beforeAll(async () => {
  let dir = process.env.DOCS_SITE_DIR;
  const base = process.env.DOCS_SITE_BASE ?? '/docs-fixture/';
  if (!dir) {
    fixture = true;
    const out = mkdtempSync(join(tmpdir(), 'nd-browser-'));
    dir = (await build({ root: join(import.meta.dirname, 'fixture'), out, env: { PAGES_BASE_PATH: base } })).outDir;
  }
  ({ url: site, server } = await serveStatic(dir, base));
  browser = await chromium.launch();
}, 180_000);

afterAll(async () => {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
});

async function open(
  path: string,
  options: { scheme?: 'light' | 'dark'; width?: number; height?: number; js?: boolean } = {},
) {
  const context = await browser.newContext({
    viewport: { width: options.width ?? 1280, height: options.height ?? 900 },
    colorScheme: options.scheme ?? 'light',
    javaScriptEnabled: options.js ?? true,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(site + path.replace(/^\//, ''), { waitUntil: 'networkidle' });
  return { page, errors };
}

async function axe(page: Page): Promise<string[]> {
  await page.addScriptTag({ path: axeSource });
  const violations = await page.evaluate(async (tags) => {
    const result = await window.axe.run(document, { runOnly: { type: 'tag', values: tags } });
    return result.violations.map(
      (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
    );
  }, AXE_TAGS);
  return violations;
}

describe('accessibility', () => {
  for (const path of PAGES) {
    test(`${path} has no axe violation and no sideways scroll on a phone`, async () => {
      const { page } = await open(path, { width: 360, height: 780 });
      expect(await axe(page)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
      await page.context().close();
    });
  }

  for (const scheme of ['light', 'dark'] as const) {
    for (const path of PAGES) {
      test(`${path} has no axe violation (${scheme})`, async () => {
        const { page, errors } = await open(path, { scheme });
        expect(await axe(page)).toEqual([]);
        expect(errors).toEqual([]);
        await page.context().close();
      });
    }

    test(`the open search dialog has no axe violation (${scheme})`, async () => {
      const { page } = await open(PAGES[1] ?? '/', { scheme });
      await page.keyboard.press('/');
      await page.getByRole('combobox').fill(QUERY);
      await page.getByRole('option').first().waitFor();
      expect(await axe(page)).toEqual([]);
      await page.context().close();
    });
  }
});

describe('keyboard', () => {
  test('the first Tab reaches the skip link, which moves focus to the content', async () => {
    const { page } = await open(PAGES[1] ?? '/');
    await page.keyboard.press('Tab');
    await expect.poll(() => page.evaluate(() => document.activeElement?.textContent)).toBe('Skip to content');
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('nd-main');
    await page.context().close();
  });

  test('/ opens the search and Enter follows the first result', async () => {
    if (!fixture) return;
    const { page } = await open('/getting-started/');
    await page.keyboard.press('/');
    await page.getByRole('combobox').fill('setup');
    await page.getByRole('option').first().waitFor();
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/guides\/setup\//);
    await page.context().close();
  });

  test("a ?q= address opens the search with that query (the home's SearchAction)", async () => {
    const { page, errors } = await open(`/?q=${encodeURIComponent(QUERY)}`);
    const input = page.getByRole('dialog', { name: 'Search' }).getByRole('combobox');
    await input.waitFor();
    expect(await input.inputValue()).toBe(QUERY);
    await page.getByRole('option').first().waitFor();
    expect(errors).toEqual([]);
    await page.context().close();
  });
});

describe('small screens', () => {
  test('the menu opens the navigation drawer, and Escape gives focus back to it', async () => {
    const { page } = await open(PAGES[1] ?? '/', { width: 390, height: 844 });
    const menu = page.getByRole('button', { name: 'Menu' });
    await menu.click();
    await page.getByRole('dialog', { name: 'Navigation' }).waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog', { name: 'Navigation' }).waitFor({ state: 'detached' });
    await expect.poll(() => menu.evaluate((element) => element === document.activeElement)).toBe(true);
    await page.context().close();
  });
});

describe('without JavaScript', () => {
  test('the content is there', async () => {
    if (!fixture) return;
    const { page } = await open('/getting-started/', { js: false });
    expect(await page.getByText('Welcome to the fixture.').isVisible()).toBe(true);
    expect(await page.getByText('Pages are prerendered: this tip is in the HTML.').isVisible()).toBe(true);
    await page.context().close();
  });
});
