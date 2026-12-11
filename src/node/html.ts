import { themeScript } from '../app/theme-script.ts';
import type { ThemeName } from '../config/types.ts';
import type { Locale } from '../i18n/locales.ts';
import { withBase } from '../url.ts';
import { ICON_FILES } from './files.ts';

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export interface ShellParts {
  /** `<html lang>`. */
  lang: Locale;
  /**
   * The page's own tags: title, description, robots, canonical, language alternates, link previews, feed and JSON-LD
   * (`headTags`).
   */
  head: string[];
  base: string;
  theme: ThemeName;
  /** The project's faceplate colour and its ink: `--nd-accent` and `--nd-accent-ink` on `<html>`. */
  accent: string;
  accentForeground: string;
  /** The theme's page background in light and dark: the browser's `theme-color`. */
  background: { light: string; dark: string };
  css: string[];
  preload: string[];
  /** Font files the first paint uses, preloaded so the text settles early. */
  fonts: string[];
  /** URL of the client entry module. */
  entry: string;
  route: string;
  /** Prerendered app markup. */
  body: string;
}

/** `<title>` and description only: the dev server's head. */
export function basicHead(title: string, description: string | null): string[] {
  return [
    `<title>${escapeHtml(title)}</title>`,
    description ? `<meta name="description" content="${escapeHtml(description)}">` : '',
  ].filter(Boolean);
}

/** The HTML document around a prerendered page. The colour-mode script runs before any stylesheet loads. */
export function shell(parts: ShellParts): string {
  const style = ` style="--nd-accent: ${escapeHtml(parts.accent)}; --nd-accent-ink: ${escapeHtml(parts.accentForeground)}"`;
  const href = (path: string) => escapeHtml(withBase(parts.base, path));
  const head = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    ...parts.head,
    '<meta name="color-scheme" content="light dark">',
    `<meta name="theme-color" content="${escapeHtml(parts.background.light)}" media="(prefers-color-scheme: light)">`,
    `<meta name="theme-color" content="${escapeHtml(parts.background.dark)}" media="(prefers-color-scheme: dark)">`,
    `<link rel="icon" href="${href(ICON_FILES.svg)}" type="image/svg+xml">`,
    `<link rel="icon" href="${href(ICON_FILES.png32)}" type="image/png" sizes="32x32">`,
    `<link rel="apple-touch-icon" href="${href(ICON_FILES.apple)}">`,
    `<link rel="manifest" href="${href('site.webmanifest')}">`,
    ...parts.fonts.map(
      (font) => `<link rel="preload" href="${escapeHtml(font)}" as="font" type="font/woff2" crossorigin>`,
    ),
    `<script>${themeScript}</script>`,
    ...parts.css.map((css) => `<link rel="stylesheet" href="${escapeHtml(css)}">`),
    ...parts.preload.map((module) => `<link rel="modulepreload" href="${escapeHtml(module)}">`),
  ];
  const route = JSON.stringify(parts.route).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="${escapeHtml(parts.lang)}" data-nt-theme="${parts.theme}" data-nt-mode="system"${style}>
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
