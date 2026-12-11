import { shell, type ShellParts } from './html.ts';

const parts: ShellParts = {
  locale: { lang: 'en', canonical: null, alternates: [], ogLocale: 'en_US', ogLocaleAlternates: [] },
  title: 'nothing ui',
  description: null,
  base: '/ui/',
  theme: 'site',
  accent: '#2f4bd8',
  accentForeground: '#ffffff',
  css: [],
  preload: [],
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
});
