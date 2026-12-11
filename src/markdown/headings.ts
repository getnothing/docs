import { valueToEstree } from 'estree-util-value-to-estree';
import GithubSlugger from 'github-slugger';
import type { Element, Root } from 'hast';
import { toString } from 'hast-util-to-string';
import type {} from 'mdast-util-mdxjs-esm';
import { visit } from 'unist-util-visit';

import type { TocItem } from '../config/types.ts';

const HEADING = /^h[1-6]$/;

/** Gives every heading a GitHub-style id and exports `toc` (the h2 and h3) from the page module. */
export function rehypeHeadings() {
  return (tree: Root) => {
    const slugger = new GithubSlugger();
    const toc: TocItem[] = [];
    visit(tree, 'element', (node: Element) => {
      if (!HEADING.test(node.tagName)) return;
      const text = toString(node).trim();
      const existing = node.properties.id;
      const id = typeof existing === 'string' && existing !== '' ? existing : slugger.slug(text);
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
