import remarkFrontmatter from 'remark-frontmatter';

import { render } from './test-utils.tsx';
import { remarkTitle } from './title.ts';

const plugins = { remarkPlugins: [remarkFrontmatter, remarkTitle] };

describe('remarkTitle', () => {
  test('removes the leading h1: the page shows the title itself', async () => {
    const { html } = await render('# Getting started\n\nIntro.\n', plugins);
    expect(html).toBe('<p>Intro.</p>');
  });

  test('looks past frontmatter and imports', async () => {
    const { html } = await render("---\ndescription: d\n---\n\nimport x from 'react';\n\n# Title\n\nBody.\n", plugins);
    expect(html).toBe('<p>Body.</p>');
  });

  test('keeps an h1 that is not the first block', async () => {
    const { html } = await render('Intro.\n\n# Later\n', plugins);
    expect(html).toBe('<p>Intro.</p>\n<h1>Later</h1>');
  });

  test('keeps a leading h2', async () => {
    const { html } = await render('## Section\n', plugins);
    expect(html).toBe('<h2>Section</h2>');
  });
});
