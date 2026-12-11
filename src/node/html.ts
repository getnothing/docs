import { themeScript } from '../app/theme-script.ts';
import type { ThemeName } from '../config/types.ts';

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export interface ShellParts {
  lang: 'en';
  title: string;
  description: string | null;
  base: string;
  theme: ThemeName;
  /** The project's faceplate colour and its ink: `--nd-accent` and `--nd-accent-ink` on `<html>`. */
  accent: string;
  accentForeground: string;
  css: string[];
  preload: string[];
  /** URL of the client entry module. */
  entry: string;
  route: string;
  /** Prerendered app markup. */
  body: string;
}

/** The HTML document around a prerendered page. The colour-mode script runs before any stylesheet loads. */
export function shell(parts: ShellParts): string {
  const style = ` style="--nd-accent: ${escapeHtml(parts.accent)}; --nd-accent-ink: ${escapeHtml(parts.accentForeground)}"`;
  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(parts.title)}</title>`,
    parts.description ? `<meta name="description" content="${escapeHtml(parts.description)}">` : '',
    `<script>${themeScript}</script>`,
    ...parts.css.map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}">`),
    ...parts.preload.map((href) => `<link rel="modulepreload" href="${escapeHtml(href)}">`),
  ].filter(Boolean);
  const route = JSON.stringify(parts.route).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="${parts.lang}" data-nt-theme="${parts.theme}" data-nt-mode="system"${style}>
<head>
${head.join('\n')}
</head>
<body>
<div id="nd-root">${parts.body}</div>
<script id="nd-route" type="application/json">${route}</script>
<script type="module" src="${escapeHtml(parts.entry)}"></script>
</body>
</html>
`;
}
