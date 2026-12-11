import type { Image, Root } from 'mdast';
import type { MdxJsxTextElement } from 'mdast-util-mdx-jsx';
import type { MdxjsEsm } from 'mdast-util-mdxjs-esm';
import { visit } from 'unist-util-visit';

import { isExternal, withBase } from '../url.ts';

/**
 * Relative images become ESM imports, so Vite fingerprints and copies them. Root-relative ones (static files) get the
 * base.
 */
export function remarkImages(options: { base?: string } = {}) {
  return (tree: Root) => {
    const imports: MdxjsEsm[] = [];
    visit(tree, 'image', (node: Image, index, parent) => {
      if (!parent || index === undefined) return;
      const url = node.url;
      if (url.startsWith('/') && !url.startsWith('//')) {
        node.url = withBase(options.base ?? '/', url);
        return;
      }
      if (url === '' || isExternal(url) || url.startsWith('#') || url.startsWith('data:')) return;
      const name = `__nd_image${imports.length}`;
      const source = url.startsWith('.') ? url : `./${url}`;
      imports.push({
        type: 'mdxjsEsm',
        value: '',
        data: {
          estree: {
            type: 'Program',
            sourceType: 'module',
            body: [
              {
                type: 'ImportDeclaration',
                attributes: [],
                specifiers: [{ type: 'ImportDefaultSpecifier', local: { type: 'Identifier', name } }],
                source: { type: 'Literal', value: source },
              },
            ],
          },
        },
      });
      const element: MdxJsxTextElement = {
        type: 'mdxJsxTextElement',
        name: 'img',
        attributes: [
          {
            type: 'mdxJsxAttribute',
            name: 'src',
            value: {
              type: 'mdxJsxAttributeValueExpression',
              value: name,
              data: {
                estree: {
                  type: 'Program',
                  sourceType: 'module',
                  body: [{ type: 'ExpressionStatement', expression: { type: 'Identifier', name } }],
                },
              },
            },
          },
          { type: 'mdxJsxAttribute', name: 'alt', value: node.alt ?? '' },
          ...(node.title ? [{ type: 'mdxJsxAttribute' as const, name: 'title', value: node.title }] : []),
        ],
        children: [],
      };
      parent.children[index] = element;
    });
    tree.children.unshift(...imports);
  };
}
