import type { Root } from 'mdast';

const PREAMBLE = new Set(['yaml', 'toml', 'mdxjsEsm']);

/**
 * Removes the page's leading `# Title`: the layout renders the title (from frontmatter or that heading) as the `h1`,
 * so the content would otherwise show it twice. An `h1` after other content is kept.
 */
export function remarkTitle() {
  return (tree: Root) => {
    const index = tree.children.findIndex((node) => !PREAMBLE.has(node.type));
    const first = tree.children[index];
    if (first?.type === 'heading' && first.depth === 1) tree.children.splice(index, 1);
  };
}
