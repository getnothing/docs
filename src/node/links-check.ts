import { isExternal } from '../url.ts';

const ORIGIN = 'https://site.invalid';

const unescapeHtml = (text: string) =>
  text
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');

/**
 * Every `href` / `src` of the rendered pages that points inside the site (under `base`) and matches no output file.
 * `files` holds output paths relative to the site root (`guides/setup/index.html`, `assets/app.css`).
 */
export function checkLinks(
  pages: Array<{ route: string; html: string }>,
  base: string,
  files: Set<string>,
): Array<{ from: string; href: string }> {
  const broken: Array<{ from: string; href: string }> = [];
  for (const page of pages) {
    const pageUrl = new URL(`${base}${page.route.slice(1)}`, ORIGIN);
    for (const match of page.html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
      const href = unescapeHtml(match[1] ?? '');
      if (!href || href.startsWith('#') || isExternal(href)) continue;
      const url = new URL(href, pageUrl);
      let path: string;
      try {
        path = decodeURIComponent(url.pathname);
      } catch {
        broken.push({ from: page.route, href });
        continue;
      }
      // Root-relative links outside the base would 404 on Pages: other sites of the domain take an absolute URL.
      if (!path.startsWith(base)) {
        broken.push({ from: page.route, href });
        continue;
      }
      const relative = path.slice(base.length);
      const candidates =
        relative === '' || relative.endsWith('/') ? [`${relative}index.html`] : [relative, `${relative}/index.html`];
      if (!candidates.some((candidate) => files.has(candidate))) broken.push({ from: page.route, href });
    }
  }
  return broken;
}
