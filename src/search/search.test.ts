import { loadIndex } from './client.ts';
import { documentsFromHtml, serializeIndex, type SearchDocument } from './documents.ts';

const dialogHtml = `<html><body><header>Site header nav</header>
<main><article data-nd-content>
  <h1>Dialog</h1>
  <p>A window overlaid on the page.</p>
  <h2 id="usage">Usage</h2><p>Wrap the trigger and the content.</p>
  <div class="nd-code"><pre><code>const a = 1;</code></pre><button>Copy code</button></div>
  <h2 id="focus">Focus</h2><p>Focus moves into the dialog and is trapped until it closes.</p>
  <h3 id="restore">Restoring focus</h3><p>On close, focus returns to the trigger.</p>
  <script>window.x = 1</script>
</article></main></body></html>`;

describe('documentsFromHtml', () => {
  test('gives every document a unique id, even for headings without an id', () => {
    const html =
      '<article data-nd-content><p>Intro.</p><h2>No id</h2><p>a</p><h2 id="x">X</h2><h2 id="x">X</h2></article>';
    const ids = documentsFromHtml({ route: '/p/', title: 'P' }, html).map((doc) => doc.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(() => serializeIndex(documentsFromHtml({ route: '/p/', title: 'P' }, html))).not.toThrow();
  });

  const docs = documentsFromHtml({ route: '/components/dialog/', title: 'Dialog' }, dialogHtml);

  test('reads only the content and splits it at h2 and h3', () => {
    expect(docs.map((doc) => [doc.heading, doc.anchor])).toEqual([
      [null, null],
      ['Usage', 'usage'],
      ['Focus', 'focus'],
      ['Restoring focus', 'restore'],
    ]);
    expect(docs.map((doc) => doc.id)).toEqual([
      '/components/dialog/',
      '/components/dialog/#usage',
      '/components/dialog/#focus',
      '/components/dialog/#restore',
    ]);
  });

  test('keeps the text, without the h1, buttons, scripts or the site chrome', () => {
    expect(docs[0]?.text).toBe('A window overlaid on the page.');
    expect(docs[1]?.text).toBe('Wrap the trigger and the content. const a = 1;');
    expect(docs.map((doc) => doc.text).join(' ')).not.toMatch(/Copy code|window\.x|Site header/);
  });

  test('carries the page title', () => {
    expect(docs.every((doc) => doc.pageTitle === 'Dialog' && doc.route === '/components/dialog/')).toBe(true);
  });

  test('returns nothing for a page without a content element', () => {
    expect(documentsFromHtml({ route: '/', title: 'Home' }, '<main><p>x</p></main>')).toEqual([]);
  });

  test('drops an empty lead', () => {
    const result = documentsFromHtml(
      { route: '/a/', title: 'A' },
      '<article data-nd-content><h2 id="b">B</h2><p>t</p></article>',
    );
    expect(result.map((doc) => doc.heading)).toEqual(['B']);
  });
});

describe('loadIndex', () => {
  const popover: SearchDocument[] = documentsFromHtml(
    { route: '/components/popover/', title: 'Popover' },
    '<article data-nd-content><p>Floating content.</p><h2 id="focus">Focus</h2><p>Focus moves into the popover.</p></article>',
  );
  const search = loadIndex(
    serializeIndex([...documentsFromHtml({ route: '/components/dialog/', title: 'Dialog' }, dialogHtml), ...popover]),
  );

  test('ranks the matching section of the matching page first', () => {
    const groups = search('dialog foc');
    expect(groups[0]?.route).toBe('/components/dialog/');
    expect(groups[0]?.hits[0]?.anchor).toBe('focus');
  });

  test('groups hits by page', () => {
    const groups = search('focus');
    expect(groups.map((group) => group.route).sort()).toEqual(['/components/dialog/', '/components/popover/']);
    expect(groups.find((group) => group.route === '/components/dialog/')?.pageTitle).toBe('Dialog');
  });

  test('tolerates typos', () => {
    expect(search('trapped')[0]?.route).toBe('/components/dialog/');
    expect(search('trappd')[0]?.route).toBe('/components/dialog/');
  });

  test('returns nothing for an empty query', () => {
    expect(search('')).toEqual([]);
    expect(search('   ')).toEqual([]);
  });

  test('builds a short excerpt with match offsets inside it', () => {
    const long = documentsFromHtml(
      { route: '/long/', title: 'Long' },
      `<article data-nd-content><h2 id="s">S</h2><p>${'filler '.repeat(60)}needle here ${'tail '.repeat(60)}</p></article>`,
    );
    const hit = loadIndex(serializeIndex(long))('needle')[0]?.hits[0];
    expect(hit?.excerpt.length).toBeLessThanOrEqual(160);
    const [start, end] = hit?.matches[0] ?? [0, 0];
    expect(hit?.excerpt.slice(start, end).toLowerCase()).toBe('needle');
  });

  test('caps the results at 8 pages of 4 hits', () => {
    const many: SearchDocument[] = [];
    for (let page = 0; page < 12; page++) {
      const sections = Array.from({ length: 6 }, (_, i) => `<h2 id="s${i}">Shared ${i}</h2><p>common words</p>`).join(
        '',
      );
      many.push(
        ...documentsFromHtml(
          { route: `/p${page}/`, title: `Page ${page}` },
          `<article data-nd-content>${sections}</article>`,
        ),
      );
    }
    const groups = loadIndex(serializeIndex(many))('common');
    expect(groups.length).toBe(8);
    expect(Math.max(...groups.map((group) => group.hits.length))).toBe(4);
  });
});
