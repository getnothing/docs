import { readFrontmatter } from './frontmatter.ts';

describe('readFrontmatter', () => {
  test('parses known fields and returns the body', () => {
    const { data, body } = readFrontmatter(
      '---\ntitle: Hello\ndescription: World\norder: 2\nsidebar_label: Hi\nhidden: false\n---\n# Body\n',
    );
    expect(data).toEqual({ title: 'Hello', description: 'World', order: 2, sidebar_label: 'Hi', hidden: false });
    expect(body).toBe('# Body\n');
  });

  test('returns empty data without frontmatter', () => {
    expect(readFrontmatter('# Only body\n')).toEqual({ data: {}, body: '# Only body\n' });
  });

  test('handles CRLF line endings', () => {
    expect(readFrontmatter('---\r\ntitle: X\r\n---\r\nBody').data.title).toBe('X');
  });

  test('rejects fields of the wrong type', () => {
    expect(() => readFrontmatter('---\norder: first\n---\n')).toThrow(/order/);
  });

  test('reads the seo overrides', () => {
    expect(readFrontmatter('---\nseo:\n  title: Short\n  description: For search results.\n---\n').data).toEqual({
      seo: { title: 'Short', description: 'For search results.' },
    });
  });

  test('rejects seo overrides of the wrong shape', () => {
    expect(() => readFrontmatter('---\nseo: short\n---\n')).toThrow(/"seo" must be a map/);
    expect(() => readFrontmatter('---\nseo:\n  title: 3\n---\n')).toThrow(/seo.title/);
  });

  test('ignores unknown fields', () => {
    expect(readFrontmatter('---\ntitle: X\nauthor: Y\n---\n').data).toEqual({ title: 'X' });
  });
});
