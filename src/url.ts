// Every internal URL of a site goes through withBase: GitHub Pages serves a project site without a custom domain under
// /<repo>/.

/** True for URLs that leave the site: a scheme (`https:`, `mailto:`) or protocol-relative `//host`. */
export function isExternal(href: string): boolean {
  return /^[a-z][a-z\d+.-]*:/i.test(href) || /^\/\/[^/]/.test(href);
}

/** The base path, always starting and ending with `/`: `undefined` and `''` give `/`, `ui` gives `/ui/`. */
export function normalizeBase(raw: string | undefined): string {
  const segments = (raw ?? '').trim().split('/').filter(Boolean);
  return segments.length === 0 ? '/' : `/${segments.join('/')}/`;
}

/** Prefixes a site path with the base. External URLs and `#hash` links are returned unchanged. */
export function withBase(base: string, path: string): string {
  if (isExternal(path) || path.startsWith('#')) return path;
  const relative = path.replace(/^\/+/, '');
  return `${normalizeBase(base)}${relative}`;
}
