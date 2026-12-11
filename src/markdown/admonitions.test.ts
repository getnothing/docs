import { remarkAdmonitions } from './admonitions.ts';
import { render } from './test-utils.tsx';

const plugins = { remarkPlugins: [remarkAdmonitions] };

describe('remarkAdmonitions', () => {
  test.each(['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'])('[!%s] becomes a Callout', async (marker) => {
    const { html } = await render(`> [!${marker}]\n> Read this **first**.\n`, plugins);
    expect(html).toBe(`<aside data-callout="${marker.toLowerCase()}"><p>Read this <strong>first</strong>.</p></aside>`);
  });

  test('works in plain Markdown files', async () => {
    const { html } = await render('> [!TIP]\n> Plain.\n', { ...plugins, format: 'md', path: '/repo/docs/a.md' });
    expect(html).toBe('<aside data-callout="tip"><p>Plain.</p></aside>');
  });

  test('keeps several paragraphs', async () => {
    const { html } = await render('> [!NOTE]\n> One.\n>\n> Two.\n', plugins);
    expect(html).toBe('<aside data-callout="note"><p>One.</p><p>Two.</p></aside>');
  });

  test('leaves an unknown marker as a blockquote', async () => {
    const { html } = await render('> [!FOO]\n> Text.\n', plugins);
    expect(html).toContain('<blockquote>');
  });

  test('renders an empty Callout for a marker without body', async () => {
    const { html } = await render('> [!WARNING]\n', plugins);
    expect(html).toBe('<aside data-callout="warning"></aside>');
  });

  test('leaves ordinary blockquotes alone', async () => {
    const { html } = await render('> Just a quote.\n', plugins);
    expect(html).toBe('<blockquote>\n<p>Just a quote.</p>\n</blockquote>');
  });
});
