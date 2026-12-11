import { breadcrumbs, type SidebarNode } from './navigation.ts';

const sidebar: SidebarNode[] = [
  { label: 'Getting started', route: '/getting-started/' },
  {
    label: 'Components',
    route: '/components/',
    children: [
      { label: 'Overlays', children: [{ label: 'Dialog', route: '/components/dialog/' }] },
      { label: 'Button', route: '/components/button/' },
    ],
  },
];

describe('breadcrumbs', () => {
  test('lists the groups above a page, outermost first', () => {
    expect(breadcrumbs(sidebar, '/components/dialog/')).toEqual([
      { label: 'Components', route: '/components/' },
      { label: 'Overlays', route: null },
    ]);
  });

  test('is empty for a top-level page and for a page outside the sidebar', () => {
    expect(breadcrumbs(sidebar, '/getting-started/')).toEqual([]);
    expect(breadcrumbs(sidebar, '/components/')).toEqual([]);
    expect(breadcrumbs(sidebar, '/nowhere/')).toEqual([]);
  });
});
