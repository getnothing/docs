import { ConfigError } from '../config/resolve.ts';
import type { ResolvedConfig, SidebarGroup } from '../config/types.ts';
import { localeRoute, type Locale } from '../i18n/locales.ts';
import type { SidebarNode } from './navigation.ts';
import type { PageEntry } from './routes.ts';

export type { SidebarNode } from './navigation.ts';
export { prevNext } from './navigation.ts';

const byOrderThenLabel = (a: { order: number; label: string }, b: { order: number; label: string }) =>
  a.order - b.order || a.label.localeCompare(b.label);

function groupLabel(key: string): string {
  const words = (key.split('/').at(-1) ?? key).replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The sidebar tree: from folders and frontmatter (`'auto'`) or from an explicit list of groups. */
export function buildSidebar(pages: PageEntry[], option: 'auto' | SidebarGroup[]): SidebarNode[] {
  if (option !== 'auto') {
    const byRoute = new Map(pages.map((page) => [page.route, page]));
    return option.map((group) => ({
      label: group.label,
      children: group.items.map((route) => {
        const page = byRoute.get(route);
        if (!page) throw new ConfigError(`sidebar group "${group.label}" lists ${route}, which is not a page`);
        return { label: page.sidebar?.label ?? page.title, route };
      }),
    }));
  }

  const listed = pages.filter((page) => page.sidebar !== null);
  const top = listed
    .filter((page) => page.sidebar?.group === null && page.kind !== 'changelog')
    .map(entry)
    .sort(byOrderThenLabel);

  const groups = new Map<string, PageEntry[]>();
  for (const page of listed) {
    const key = page.sidebar?.group;
    if (key) groups.set(key, [...(groups.get(key) ?? []), page]);
  }
  const groupNodes = [...groups].map(([key, members]) => {
    const index = members.find((page) => page.kind === 'content' && page.key === `/${key.toLowerCase()}/`);
    const children = members
      .filter((page) => page !== index)
      .map(entry)
      .sort(byOrderThenLabel)
      .map((item) => item.node);
    const label = index ? entry(index).label : groupLabel(key);
    const node: SidebarNode = index ? { label, route: index.route, children } : { label, children };
    return { order: index?.sidebar?.order ?? Number.MAX_SAFE_INTEGER, label, node };
  });
  groupNodes.sort(byOrderThenLabel);

  const changelog = listed.filter((page) => page.kind === 'changelog').map(leaf);
  return [...top.map((entry) => entry.node), ...groupNodes.map((entry) => entry.node), ...changelog];
}

function entry(page: PageEntry): { order: number; label: string; node: SidebarNode } {
  return {
    order: page.sidebar?.order ?? Number.MAX_SAFE_INTEGER,
    label: page.sidebar?.label ?? page.title,
    node: leaf(page),
  };
}

function leaf(page: PageEntry): SidebarNode {
  return { label: page.sidebar?.label ?? page.title, route: page.route };
}

/**
 * One sidebar per locale, each from that locale's pages. The routes of an explicit sidebar are the default locale's:
 * each locale lists the same pages under its own prefix.
 */
export function buildSidebars(
  config: Pick<ResolvedConfig, 'locales' | 'defaultLocale' | 'sidebar'>,
  pages: PageEntry[],
): Partial<Record<Locale, SidebarNode[]>> {
  const sidebars: Partial<Record<Locale, SidebarNode[]>> = {};
  for (const locale of config.locales) {
    const option =
      config.sidebar === 'auto'
        ? 'auto'
        : config.sidebar.map((group) => ({
            ...group,
            items: group.items.map((route) => localeRoute(config, route, locale)),
          }));
    sidebars[locale] = buildSidebar(
      pages.filter((page) => page.locale === locale),
      option,
    );
  }
  return sidebars;
}
