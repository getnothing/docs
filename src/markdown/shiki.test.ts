import { shikiPlugin } from './pipeline.ts';
import { render } from './test-utils.tsx';

describe('code highlighting', () => {
  test('emits light and dark colours as CSS variables', async () => {
    const { html } = await render('```tsx\nconst a = <b />;\n```\n', { rehypePlugins: [shikiPlugin()] });
    expect(html).toMatch(/<pre class="shiki[^"]*"/);
    expect(html).toContain('--shiki-light');
    expect(html).toContain('--shiki-dark');
  });

  test('falls back to plain text for an unknown language', async () => {
    const { html } = await render('```nonsense-lang\nhello\n```\n', { rehypePlugins: [shikiPlugin()] });
    expect(html).toContain('hello');
    expect(html).toMatch(/<pre class="shiki/);
  });
});
