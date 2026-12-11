import type { Options as MdxRollupOptions } from '@mdx-js/rollup';
import rehypeShiki from '@shikijs/rehype';
import rehypeRaw from 'rehype-raw';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import type { Pluggable } from 'unified';

import type { ResolvedConfig } from '../config/types.ts';
import { remarkAdmonitions } from './admonitions.ts';
import { rehypeHeadings } from './headings.ts';
import { remarkImages } from './images.ts';
import { remarkLinks } from './links.ts';
import { rehypeTableLabels } from './tables.ts';
import { remarkTitle } from './title.ts';

// The high-contrast light theme: github-light keywords fall under 4.5:1 on the code background.
export const SHIKI_THEMES = { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' } as const;

/** Shiki with a light and a dark theme as CSS variables (`--shiki-light`, `--shiki-dark`), no inline default colour. */
export function shikiPlugin(): Pluggable {
  return [
    rehypeShiki,
    {
      themes: SHIKI_THEMES,
      defaultColor: false,
      lazy: true,
      fallbackLanguage: 'text',
    },
  ];
}

const MDX_NODES = ['mdxjsEsm', 'mdxFlowExpression', 'mdxJsxFlowElement', 'mdxJsxTextElement', 'mdxTextExpression'];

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
        {
          routesByFile,
          repoRoot: config.root,
          repoUrl: config.repoUrl,
          branch: config.editBranch,
          base: config.base,
          contentDir: config.contentDir,
          locales: config,
        },
      ],
      [remarkImages, { base: config.base }],
    ],
    // Raw HTML in `.md` pages (a README's <details>, <kbd>) is kept; MDX nodes pass through untouched.
    rehypePlugins: [[rehypeRaw, { passThrough: MDX_NODES }], rehypeHeadings, rehypeTableLabels, shikiPlugin()],
  };
}
