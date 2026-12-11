// Pure: used by the browser bundle (sidebar, previous / next links), so it imports nothing from Node.

export interface SidebarNode {
  label: string;
  route?: string;
  children?: SidebarNode[];
}

/** Previous and next pages of `route` in reading order. */
export function prevNext(
  sidebar: SidebarNode[],
  route: string,
): { prev: SidebarNode | null; next: SidebarNode | null } {
  const order = flatten(sidebar);
  const index = order.findIndex((node) => node.route === route);
  if (index === -1) return { prev: null, next: null };
  return { prev: order[index - 1] ?? null, next: order[index + 1] ?? null };
}

function flatten(nodes: SidebarNode[]): SidebarNode[] {
  return nodes.flatMap((node) => [
    ...(node.route ? [{ label: node.label, route: node.route }] : []),
    ...flatten(node.children ?? []),
  ]);
}

/** The groups above `route` in the sidebar, outermost first; empty for a top-level page or one outside the sidebar. */
export function breadcrumbs(sidebar: SidebarNode[], route: string): Array<{ label: string; route: string | null }> {
  for (const node of sidebar) {
    if (!node.children) continue;
    if (node.children.some((child) => child.route === route)) return [{ label: node.label, route: node.route ?? null }];
    const below = breadcrumbs(node.children, route);
    if (below.length > 0) return [{ label: node.label, route: node.route ?? null }, ...below];
  }
  return [];
}
