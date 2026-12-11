import type { Element, Root } from 'hast';
import { toString } from 'hast-util-to-string';
import { visit } from 'unist-util-visit';

const HEADING = /^h[1-6]$/;

/**
 * Names every table after the heading above it (`Props table`), numbered when a section holds several, so the
 * scrollable region each table renders in has a unique name (axe `landmark-unique`). Read by the `table` MDX component
 * as `data-label`.
 */
export function rehypeTableLabels() {
  return (tree: Root) => {
    let heading: string | null = null;
    const used = new Map<string, number>();
    visit(tree, 'element', (node: Element) => {
      if (HEADING.test(node.tagName)) {
        heading = toString(node).trim() || null;
        return;
      }
      if (node.tagName !== 'table') return;
      const base = heading === null ? 'Table' : `${heading} table`;
      const count = (used.get(base) ?? 0) + 1;
      used.set(base, count);
      node.properties.dataLabel = count === 1 ? base : `${base} ${count}`;
    });
  };
}
