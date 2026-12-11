import type { Element, ElementContent, Root } from 'hast';
import { fromHtml } from 'hast-util-from-html';
import MiniSearch from 'minisearch';

import { INDEX_OPTIONS, type SearchDocument } from './options.ts';

export type { SearchDocument } from './options.ts';

const SKIPPED = new Set(['button', 'script', 'style', 'template', 'h1']);

function findContent(node: Root | Element): Element | null {
  for (const child of node.children) {
    if (child.type !== 'element') continue;
    if (child.properties.dataNdContent !== undefined) return child;
    const found = findContent(child);
    if (found) return found;
  }
  return null;
}

function headingText(node: Element): string {
  return collect(node.children).trim();
}

function collect(nodes: ElementContent[]): string {
  return nodes
    .map((node) => {
      if (node.type === 'text') return node.value;
      if (node.type !== 'element' || SKIPPED.has(node.tagName)) return '';
      return ` ${collect(node.children)} `;
    })
    .join('');
}

/** One search document for the page lead and one per h2 / h3, read from the prerendered `[data-nd-content]`. */
export function documentsFromHtml(page: { route: string; title: string }, html: string): SearchDocument[] {
  const content = findContent(fromHtml(html));
  if (!content) return [];

  const sections: Array<{ heading: string | null; anchor: string | null; text: string[] }> = [
    { heading: null, anchor: null, text: [] },
  ];
  const walk = (nodes: ElementContent[]) => {
    for (const node of nodes) {
      if (node.type === 'text') {
        sections.at(-1)?.text.push(node.value);
      } else if (node.type === 'element' && !SKIPPED.has(node.tagName)) {
        if (node.tagName === 'h2' || node.tagName === 'h3') {
          const id = node.properties.id;
          sections.push({ heading: headingText(node), anchor: typeof id === 'string' ? id : null, text: [] });
        } else {
          sections.at(-1)?.text.push(' ');
          walk(node.children);
          sections.at(-1)?.text.push(' ');
        }
      }
    }
  };
  walk(content.children);

  const seen = new Set<string>();
  const unique = (id: string) => {
    let candidate = id;
    for (let n = 1; seen.has(candidate); n += 1) candidate = `${id}~${n}`;
    seen.add(candidate);
    return candidate;
  };

  return sections
    .map((section) => ({ ...section, text: section.text.join('').replace(/\s+/g, ' ').trim() }))
    .filter((section) => section.heading !== null || section.text !== '')
    .map((section, index) => ({
      // A heading without an id, or two with the same one, must still give MiniSearch distinct ids.
      id: unique(documentId(page.route, section.anchor, index)),
      route: page.route,
      pageTitle: page.title,
      heading: section.heading,
      anchor: section.anchor,
      text: section.text,
    }));
}

function documentId(route: string, anchor: string | null, index: number): string {
  if (anchor) return `${route}#${anchor}`;
  return index === 0 ? route : `${route}#${index}`;
}

/** The index the browser loads from `search-index.json`. */
export function serializeIndex(documents: SearchDocument[]): string {
  const index = new MiniSearch<SearchDocument>(INDEX_OPTIONS);
  index.addAll(documents);
  return JSON.stringify(index);
}
