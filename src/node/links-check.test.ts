import { checkLinks } from './links-check.ts';

const FILES = new Set([
  'index.html',
  'guides/index.html',
  'guides/setup/index.html',
  'assets/app.css',
  'search-index.json',
]);

describe('checkLinks', () => {
  test('accepts pages, assets and files under the base', () => {
    const html = `<a href="/ui/guides/setup/">a</a><a href="/ui/guides/setup/#x">b</a><a href="../">c</a>
      <link href="/ui/assets/app.css"><a href="/ui/search-index.json">d</a><a href="/ui/guides">e</a>`;
    expect(checkLinks([{ route: '/guides/', html }], '/ui/', FILES)).toEqual([]);
  });

  test('ignores external links and anchors', () => {
    const html = '<a href="https://x.dev/">a</a><a href="#top">b</a><a href="mailto:a@b.c">c</a>';
    expect(checkLinks([{ route: '/', html }], '/ui/', FILES)).toEqual([]);
  });

  test('reports root-relative links outside the base: other sites take an absolute URL', () => {
    const html = '<a href="/storybook/">a</a><a href="/guides/setup/">b</a>';
    expect(checkLinks([{ route: '/', html }], '/ui/', FILES)).toEqual([
      { from: '/', href: '/storybook/' },
      { from: '/', href: '/guides/setup/' },
    ]);
  });

  test('reports links to missing pages, relative ones included', () => {
    const html = '<a href="./nope.mdx">a</a><a href="/ui/gone/">b</a><a href="/ui/guides/setup/?a=1&amp;b=2">c</a>';
    expect(checkLinks([{ route: '/guides/', html }], '/ui/', FILES)).toEqual([
      { from: '/guides/', href: './nope.mdx' },
      { from: '/guides/', href: '/ui/gone/' },
    ]);
  });

  test('works at the domain root', () => {
    expect(checkLinks([{ route: '/', html: '<a href="/guides/">a</a><a href="/missing/">b</a>' }], '/', FILES)).toEqual(
      [{ from: '/', href: '/missing/' }],
    );
  });
});
