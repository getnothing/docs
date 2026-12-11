import { basicHead, shell, type ShellParts } from './html.ts';

const parts: ShellParts = {
  lang: 'en',
  head: basicHead('nothing ui', null),
  base: '/ui/',
  theme: 'site',
  accent: '#2f4bd8',
  accentForeground: '#ffffff',
  background: { light: '#e9ebea', dark: '#1b1d1f' },
  css: ['/ui/assets/app.css'],
  preload: [],
  fonts: ['/ui/assets/recursive-latin-full-normal.woff2'],
  entry: '/ui/entry.js',
  route: '/',
  body: '',
};

describe('shell', () => {
  test("sets the project's faceplate colour and its ink, leaving the theme's primary alone", () => {
    const html = shell(parts);
    expect(html).toContain('style="--nd-accent: #2f4bd8; --nd-accent-ink: #ffffff"');
    expect(html).not.toContain('--nt-primary');
  });

  test('escapes the accent', () => {
    expect(shell({ ...parts, accent: '"><script>' })).not.toContain('"><script>');
  });

  test('carries the page tags, the colour scheme and the theme colour of each mode', () => {
    const html = shell({ ...parts, head: ['<title>T</title>', '<meta name="robots" content="noindex">'] });
    expect(html).toContain('<title>T</title>\n<meta name="robots" content="noindex">');
    expect(html).toContain('<meta name="color-scheme" content="light dark">');
    expect(html).toContain('<meta name="theme-color" content="#e9ebea" media="(prefers-color-scheme: light)">');
    expect(html).toContain('<meta name="theme-color" content="#1b1d1f" media="(prefers-color-scheme: dark)">');
  });

  test('links the icons and the manifest under the base', () => {
    const html = shell(parts);
    expect(html).toContain('<link rel="icon" href="/ui/favicon.svg" type="image/svg+xml">');
    expect(html).toContain('<link rel="icon" href="/ui/favicon-32x32.png" type="image/png" sizes="32x32">');
    expect(html).toContain('<link rel="apple-touch-icon" href="/ui/apple-touch-icon.png">');
    expect(html).toContain('<link rel="manifest" href="/ui/site.webmanifest">');
  });

  test('preloads the fonts before the stylesheets that use them', () => {
    const html = shell(parts);
    const preload =
      '<link rel="preload" href="/ui/assets/recursive-latin-full-normal.woff2" as="font" type="font/woff2" crossorigin>';
    expect(html).toContain(preload);
    expect(html.indexOf(preload)).toBeLessThan(html.indexOf('rel="stylesheet"'));
  });
});
