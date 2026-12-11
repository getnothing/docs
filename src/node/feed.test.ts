import { atomFeed, releaseDates, releasesFromHtml } from './feed.ts';

const page =
  '<main><article data-nd-content=""><h1>Changelog</h1>' +
  '<h2 id="110">1.1.0</h2><h3 id="minor-changes">Minor Changes</h3><ul><li>Add <code>&lt;Card&gt;</code>.</li></ul>' +
  '<h2 id="100">1.0.0</h2><p>First <a href="/docs/getting-started/">release</a>.</p></article></main>';

describe('releasesFromHtml', () => {
  test('splits the changelog content at each h2', () => {
    expect(releasesFromHtml(page)).toEqual([
      {
        title: '1.1.0',
        anchor: '110',
        html: '<h3 id="minor-changes">Minor Changes</h3><ul><li>Add <code>&#x3C;Card></code>.</li></ul>',
      },
      { title: '1.0.0', anchor: '100', html: '<p>First <a href="/docs/getting-started/">release</a>.</p>' },
    ]);
  });
});

describe('releaseDates', () => {
  test('maps each ## heading to the date of its line', () => {
    const source = '# Changelog\n\n## 1.1.0\n\n- x\n\n## 1.0.0\n';
    const lines = new Map([
      [3, '2026-02-01T00:00:00+00:00'],
      [7, '2026-01-01T00:00:00+00:00'],
    ]);
    expect(releaseDates(source, lines)).toEqual(
      new Map([
        ['1.1.0', '2026-02-01T00:00:00+00:00'],
        ['1.0.0', '2026-01-01T00:00:00+00:00'],
      ]),
    );
  });
});

describe('atomFeed', () => {
  const feed = atomFeed({
    project: 'nothing ui',
    page: 'https://ui.getnothing.dev/changelog/',
    self: 'https://ui.getnothing.dev/changelog.xml',
    releases: releasesFromHtml(page),
    dates: new Map([['1.0.0', '2026-01-01T00:00:00+00:00']]),
    fallbackDate: '2026-03-01T00:00:00Z',
  });

  test('is an Atom feed of the releases, newest first, with their notes escaped', () => {
    expect(feed).toMatch(/^<\?xml version="1.0" encoding="utf-8"\?>\n<feed xmlns="http:\/\/www.w3.org\/2005\/Atom"/);
    expect(feed).toContain(
      '<link rel="self" type="application/atom+xml" href="https://ui.getnothing.dev/changelog.xml"/>',
    );
    expect(feed).toContain('<id>https://ui.getnothing.dev/changelog/#110</id>');
    expect(feed).toContain('<title>nothing ui 1.1.0</title>');
    expect(feed.indexOf('1.1.0')).toBeLessThan(feed.indexOf('nothing ui 1.0.0'));
    expect(feed).toContain(
      '<content type="html" xml:base="https://ui.getnothing.dev/changelog/">&lt;p&gt;First &lt;a href=&quot;/docs/getting-started/&quot;&gt;release&lt;/a&gt;.&lt;/p&gt;</content>',
    );
  });

  test('dates releases from git, the others and the feed from the fallback when unknown', () => {
    const updated = [...feed.matchAll(/<updated>(.*?)<\/updated>/g)].map((match) => match[1]);
    expect(updated).toEqual(['2026-01-01T00:00:00+00:00', '2026-03-01T00:00:00Z', '2026-01-01T00:00:00+00:00']);
  });
});
