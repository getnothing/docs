import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import type { Image, Root } from 'mdast';
import type { MdxJsxTextElement } from 'mdast-util-mdx-jsx';
import type { MdxjsEsm } from 'mdast-util-mdxjs-esm';
import { visit } from 'unist-util-visit';
import type { VFile } from 'vfile';

import { isExternal, withBase } from '../url.ts';
import { imageSize } from './image-size.ts';

/** The image's intrinsic size, read from the file next to the page: the browser reserves its box (no layout shift). */
function sizeOf(file: VFile, url: string): { width: number; height: number } | null {
  if (!file.path) return null;
  try {
    return imageSize(readFileSync(resolve(dirname(file.path), decodeURI(url.split(/[?#]/)[0] ?? url))));
  } catch {
    return null;
  }
}

/**
 * Relative images become ESM imports, so Vite fingerprints and copies them, with their width and height read from the
 * file. Root-relative ones (static files) get the base. Every image loads lazily (`img` in the MDX components).
 */
export function remarkImages(options: { base?: string } = {}) {
  return (tree: Root, file: VFile) => {
    const imports: MdxjsEsm[] = [];
    visit(tree, 'image', (node: Image, index, parent) => {
      if (!parent || index === undefined) return;
      const url = node.url;
      if (url.startsWith('/') && !url.startsWith('//')) {
        node.url = withBase(options.base ?? '/', url);
        return;
      }
      if (url === '' || isExternal(url) || url.startsWith('#') || url.startsWith('data:')) return;
      const size = sizeOf(file, url);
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
          ...(size
            ? [
                { type: 'mdxJsxAttribute' as const, name: 'width', value: String(size.width) },
                { type: 'mdxJsxAttribute' as const, name: 'height', value: String(size.height) },
              ]
            : []),
        ],
        children: [],
      };
      parent.children[index] = element;
    });
    tree.children.unshift(...imports);
  };
}
