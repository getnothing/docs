import { auditPage } from './audit.ts';

describe('auditPage', () => {
  test('a sound page has nothing to report', () => {
    const html =
      '<header><a href="/"><span>nothing ui</span></a></header><main><h1>T</h1><h2>A</h2><h3>B</h3><h2>C</h2>' +
      '<img src="a.png" alt="A chart"><img src="b.png" alt=""><a href="/x/" aria-label="Next: X">Next</a></main>';
    expect(auditPage('/a/', html)).toEqual([]);
  });

  test('reports a page without an h1, or with several', () => {
    expect(auditPage('/a/', '<h2>A</h2>')).toEqual(['/a/: no h1']);
    expect(auditPage('/a/', '<h1>A</h1><h1>B</h1>')).toEqual(['/a/: 2 h1 headings (one per page)']);
  });

  test('reports skipped heading levels', () => {
    expect(auditPage('/a/', '<h1>A</h1><h3>B</h3>')).toEqual(['/a/: heading "B" is an h3 after an h1']);
  });

  test('reports images without alt and links without a descriptive name', () => {
    const html = '<h1>A</h1><img src="x.png"><a href="/b/">click here</a><a href="/c/"><svg></svg></a>';
    expect(auditPage('/a/', html)).toEqual([
      '/a/: an image without alt (x.png)',
      '/a/: a link named "click here" (/b/); say where it goes',
      '/a/: a link without a name (/c/)',
    ]);
  });

  test("a navigation link is named by its page's title, even a page called Link", () => {
    const html = '<nav><a href="/components/link/">Link</a></nav><h1>A</h1><p><a href="/b/">here</a></p>';
    expect(auditPage('/a/', html)).toEqual(['/a/: a link named "here" (/b/); say where it goes']);
  });
});
