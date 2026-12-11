import { isExternal, normalizeBase, withBase } from './url.ts';

describe('normalizeBase', () => {
  test.each([
    [undefined, '/'],
    ['', '/'],
    ['/', '/'],
    ['ui', '/ui/'],
    ['/ui', '/ui/'],
    ['/ui/', '/ui/'],
    ['/ui/storybook', '/ui/storybook/'],
    ['  /ui  ', '/ui/'],
    ['//ui//', '/ui/'],
  ])('%j → %s', (raw, expected) => {
    expect(normalizeBase(raw)).toBe(expected);
  });
});

describe('withBase', () => {
  test.each([
    ['/ui/', '/', '/ui/'],
    ['/ui/', '', '/ui/'],
    ['/ui/', 'getting-started/', '/ui/getting-started/'],
    ['/ui/', '/changelog/', '/ui/changelog/'],
    ['/', 'a/', '/a/'],
    ['/', '/', '/'],
    ['/ui/storybook/', 'x/', '/ui/storybook/x/'],
    ['/ui/', 'search-index.json', '/ui/search-index.json'],
    ['/ui/', 'guides/setup/#install', '/ui/guides/setup/#install'],
    ['/ui/', 'https://x.dev', 'https://x.dev'],
    ['/ui/', '#a', '#a'],
    ['/ui/', 'mailto:a@b.c', 'mailto:a@b.c'],
    ['/ui/', '//cdn.example/x.js', '//cdn.example/x.js'],
  ])('withBase(%s, %s) → %s', (base, path, expected) => {
    expect(withBase(base, path)).toBe(expected);
  });

  test('never produces a double slash', () => {
    expect(withBase('/', '//')).not.toMatch(/^\/\//);
  });
});

describe('isExternal', () => {
  test.each([
    ['https://github.com', true],
    ['http://x', true],
    ['mailto:a@b.c', true],
    ['//cdn.example/x', true],
    ['/ui/', false],
    ['guide/', false],
    ['#top', false],
  ])('%s → %s', (href, expected) => {
    expect(isExternal(href)).toBe(expected);
  });
});
