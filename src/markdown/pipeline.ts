import type { Options as MdxRollupOptions } from '@mdx-js/rollup';
import rehypeShiki from '@shikijs/rehype';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import type { Pluggable } from 'unified';

import type { ResolvedConfig } from '../config/types.ts';
import { remarkAdmonitions } from './admonitions.ts';
import { rehypeHeadings } from './headings.ts';
import { remarkImages } from './images.ts';
import { remarkLinks } from './links.ts';
import { remarkTitle } from './title.ts';

/** Shiki with a light and a dark theme as CSS variables (`--shiki-light`, `--shiki-dark`), no inline default colour. */
export function shikiPlugin(): Pluggable {
  return [
    rehypeShiki,
    {
      // The high-contrast light theme: github-light keywords fall under 4.5:1 on the code background.
      themes: { light: 'github-light-high-contrast', dark: 'github-dark' },
      defaultColor: false,
      lazy: true,
      fallbackLanguage: 'text',
    },
  ];
}

/** Options for `@mdx-js/rollup`: the whole Markdown pipeline of a site. */
export function mdxOptions(config: ResolvedConfig, routesByFile: Map<string, string>): MdxRollupOptions {
  return {
    remarkPlugins: [
      remarkGfm,
      remarkFrontmatter,
      [remarkMdxFrontmatter, { name: 'frontmatter' }],
      remarkTitle,
      remarkAdmonitions,
      [
        remarkLinks,
        { routesByFile, repoRoot: config.root, repoUrl: config.repoUrl, branch: config.editBranch, base: config.base },
      ],
      remarkImages,
    ],
    rehypePlugins: [rehypeHeadings, shikiPlugin()],
  };
}
