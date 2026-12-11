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
