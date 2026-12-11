import { rehypeHeadings } from './headings.ts';
import { render } from './test-utils.tsx';

const plugins = { rehypePlugins: [rehypeHeadings] };

describe('rehypeHeadings', () => {
  test('gives duplicate headings unique ids', async () => {
    const { html } = await render('## Usage\n\n## Usage\n', plugins);
    expect(html).toContain('<h2 id="usage">');
    expect(html).toContain('<h2 id="usage-1">');
  });

  test('slugs accents, emoji and code like GitHub', async () => {
    const { html } = await render('## Café ☕\n\n## `asChild` prop\n', plugins);
    expect(html).toContain('id="café-"');
    expect(html).toContain('id="aschild-prop"');
  });

  test('gives a heading with nothing to slug a unique id', async () => {
    const { html } = await render('## 🎉\n\n## ✨\n', plugins);
    expect(html).toContain('<h2 id="section">');
    expect(html).toContain('<h2 id="section-1">');
  });

  test('never reuses an id written by hand', async () => {
    const { html } = await render('## Usage\n\n<h2 id="usage">By hand</h2>\n', plugins);
    expect(html).toContain('<h2 id="usage-1">Usage</h2>');
    expect(html).toContain('<h2 id="usage">By hand</h2>');
  });

  test('exports a toc of h2 and h3 only, in order', async () => {
    const { exports } = await render('# Title\n\n## One\n\n### One a\n\n#### Deep\n\n## Two\n', plugins);
    expect(exports.toc).toEqual([
      { id: 'one', text: 'One', depth: 2 },
      { id: 'one-a', text: 'One a', depth: 3 },
      { id: 'two', text: 'Two', depth: 2 },
    ]);
  });

  test('exports an empty toc for a page without sections', async () => {
    const { exports } = await render('Just text.\n', plugins);
    expect(exports.toc).toEqual([]);
  });
});
