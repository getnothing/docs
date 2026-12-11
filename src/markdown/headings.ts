import { valueToEstree } from 'estree-util-value-to-estree';
import GithubSlugger, { slug as slugOf } from 'github-slugger';
import type { Element, Root } from 'hast';
import { toString } from 'hast-util-to-string';
import type {} from 'mdast-util-mdx-jsx';
import type {} from 'mdast-util-mdxjs-esm';
import { visit } from 'unist-util-visit';

import type { TocItem } from '../config/types.ts';

const HEADING = /^h[1-6]$/;

/** Gives every heading a GitHub-style id and exports `toc` (the h2 and h3) from the page module. */
export function rehypeHeadings() {
  return (tree: Root) => {
    const slugger = new GithubSlugger();
    const toc: TocItem[] = [];
    // Ids written by hand are kept, and never given to another heading.
    const taken = new Set<string>();
    visit(tree, (node) => {
      if (node.type === 'element') {
        const id = node.properties.id;
        if (typeof id === 'string' && id !== '') taken.add(id);
      } else if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
        for (const attribute of node.attributes) {
          if (attribute.type === 'mdxJsxAttribute' && attribute.name === 'id' && typeof attribute.value === 'string') {
            taken.add(attribute.value);
          }
        }
      }
    });
    const slug = (text: string) => {
      // A heading of emoji or symbols only slugs to nothing (or to dashes).
      const source = slugOf(text).replace(/-/g, '') === '' ? 'section' : text;
      let id = slugger.slug(source);
      while (taken.has(id)) id = slugger.slug(source);
      return id;
    };
    visit(tree, 'element', (node: Element) => {
      if (!HEADING.test(node.tagName)) return;
      const text = toString(node).trim();
      const existing = node.properties.id;
      const id = typeof existing === 'string' && existing !== '' ? existing : slug(text);
      node.properties.id = id;
      if (node.tagName === 'h2' || node.tagName === 'h3') toc.push({ id, text, depth: node.tagName === 'h2' ? 2 : 3 });
    });
    tree.children.unshift({
      type: 'mdxjsEsm',
      value: '',
      data: {
        estree: {
          type: 'Program',
          sourceType: 'module',
          body: [
            {
              type: 'ExportNamedDeclaration',
              specifiers: [],
              attributes: [],
              declaration: {
                type: 'VariableDeclaration',
                kind: 'const',
                declarations: [
                  { type: 'VariableDeclarator', id: { type: 'Identifier', name: 'toc' }, init: valueToEstree(toc) },
                ],
              },
            },
          ],
        },
      },
    });
  };
}
