import type { ResolvedConfig } from '../config/types.ts';
import type { PageEntry } from '../content/routes.ts';
import { withBase } from '../url.ts';

const escapeXml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

/** Output file of a route: `/` → `index.html`, `/404/` → `404.html`, `/a/b/` → `a/b/index.html`. */
export function routeFile(route: string): string {
  if (route === '/404/') return '404.html';
  return `${route.slice(1)}index.html`;
}

/** Pages listed in the sitemap, `llms.txt` and the search index: not hidden, not the 404. */
export function isListed(page: PageEntry): boolean {
  return page.kind !== 'not-found' && page.frontmatter.hidden !== true;
}

export function sitemap(siteUrl: string, base: string, routes: string[]): string {
  const origin = siteUrl.replace(/\/+$/, '');
  const urls = routes.map((route) => `  <url><loc>${escapeXml(origin + withBase(base, route))}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/** `llms.txt` (llmstxt.org): the site title, its tagline, then one link per page with its description. */
export function llmsTxt(config: ResolvedConfig, pages: PageEntry[]): string {
  const origin = config.siteUrl.replace(/\/+$/, '');
  const line = (page: PageEntry) =>
    `- [${page.title}](${origin}${withBase(config.base, page.route)})${page.description ? `: ${page.description}` : ''}`;
  const listed = pages.filter((page) => isListed(page) && page.kind !== 'home');
  const docs = listed.filter((page) => page.kind !== 'changelog').map(line);
  const optional = listed.filter((page) => page.kind === 'changelog').map(line);
  return [
    `# ${config.title}`,
    '',
    `> ${config.tagline}`,
    '',
    `Source: ${config.repoUrl}`,
    '',
    '## Docs',
    '',
    ...docs,
    ...(optional.length > 0 ? ['', '## Optional', '', ...optional] : []),
    '',
  ].join('\n');
}
