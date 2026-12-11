import type { PageEntry } from './routes.ts';
import { buildSidebar, prevNext } from './sidebar.ts';

const MAX = Number.MAX_SAFE_INTEGER;

function page(
  route: string,
  title: string,
  sidebar: PageEntry['sidebar'],
  kind: PageEntry['kind'] = 'content',
): PageEntry {
  return {
    route,
    locale: 'en',
    key: route,
    translated: true,
    kind,
    file: null,
    title,
    description: null,
    frontmatter: {},
    sidebar,
    editUrl: null,
    updated: null,
  };
}

const pages: PageEntry[] = [
  page('/', 'Home', null, 'home'),
  page('/zeta/', 'Zeta', { group: null, order: MAX, label: 'Zeta' }),
  page('/getting-started/', 'Getting started', { group: null, order: 1, label: 'Getting started' }),
  page('/alpha/', 'Alpha', { group: null, order: MAX, label: 'Alpha' }),
  page('/guides/', 'All the guides', { group: 'guides', order: 2, label: 'All the guides' }),
  page('/guides/setup/', 'Setup', { group: 'guides', order: MAX, label: 'Setup' }),
  page('/guides/advanced/', 'Advanced', { group: 'guides', order: 1, label: 'Advanced' }),
  page('/components/dialog/', 'Dialog', { group: 'Components', order: MAX, label: 'Dialog' }, 'generated'),
  page('/changelog/', 'Changelog', { group: null, order: MAX, label: 'Changelog' }, 'changelog'),
  page('/404/', 'Not found', null, 'not-found'),
];

describe('buildSidebar auto', () => {
  const sidebar = buildSidebar(pages, 'auto');

  test('lists top-level pages by order then title, then groups, then the changelog', () => {
    expect(sidebar.map((node) => node.label)).toEqual([
      'Getting started',
      'Alpha',
      'Zeta',
      'All the guides',
      'Components',
      'Changelog',
    ]);
  });

  test('labels a folder group with its index title and links it', () => {
    const guides = sidebar.find((node) => node.label === 'All the guides');
    expect(guides?.route).toBe('/guides/');
    expect(guides?.children?.map((node) => node.label)).toEqual(['Advanced', 'Setup']);
  });

  test('labels a group without index from its key', () => {
    const components = sidebar.find((node) => node.label === 'Components');
    expect(components?.route).toBeUndefined();
    expect(components?.children).toEqual([{ label: 'Dialog', route: '/components/dialog/' }]);
  });

  test('capitalises a folder key without index', () => {
    const result = buildSidebar(
      [page('/api-reference/x/', 'X', { group: 'api-reference', order: MAX, label: 'X' })],
      'auto',
    );
    expect(result[0]?.label).toBe('Api reference');
  });
});

describe('buildSidebar explicit', () => {
  test('keeps the given order', () => {
    const result = buildSidebar(pages, [{ label: 'Start', items: ['/zeta/', '/getting-started/'] }]);
    expect(result).toEqual([
      {
        label: 'Start',
        children: [
          { label: 'Zeta', route: '/zeta/' },
          { label: 'Getting started', route: '/getting-started/' },
        ],
      },
    ]);
  });

  test('rejects unknown routes, naming them', () => {
    expect(() => buildSidebar(pages, [{ label: 'Start', items: ['/nope/'] }])).toThrow(/\/nope\//);
  });
});

describe('prevNext', () => {
  const sidebar = buildSidebar(pages, 'auto');

  test('follows the flattened sidebar order', () => {
    expect(prevNext(sidebar, '/alpha/')).toEqual({
      prev: { label: 'Getting started', route: '/getting-started/' },
      next: { label: 'Zeta', route: '/zeta/' },
    });
    expect(prevNext(sidebar, '/guides/').next).toEqual({ label: 'Advanced', route: '/guides/advanced/' });
  });

  test('has no previous page at the start and no next at the end', () => {
    expect(prevNext(sidebar, '/getting-started/').prev).toBeNull();
    expect(prevNext(sidebar, '/changelog/').next).toBeNull();
  });

  test('returns nothing for a page outside the sidebar', () => {
    expect(prevNext(sidebar, '/')).toEqual({ prev: null, next: null });
  });
});
