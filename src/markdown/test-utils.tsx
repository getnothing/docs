import { compile, run } from '@mdx-js/mdx';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as runtime from 'react/jsx-runtime';
import type { PluggableList } from 'unified';

export interface Rendered {
  html: string;
  exports: Record<string, unknown>;
}

function Callout(props: { type: string; children?: ReactNode }) {
  return <aside data-callout={props.type}>{props.children}</aside>;
}

/** Compiles an MDX / Markdown snippet with the given plugins and renders it to HTML. */
export async function render(
  source: string,
  options: { path?: string; remarkPlugins?: PluggableList; rehypePlugins?: PluggableList; format?: 'md' | 'mdx' } = {},
): Promise<Rendered> {
  const code = await compile(
    { value: source, path: options.path ?? '/repo/docs/page.mdx' },
    {
      outputFormat: 'function-body',
      format: options.format ?? 'mdx',
      remarkPlugins: options.remarkPlugins ?? [],
      rehypePlugins: options.rehypePlugins ?? [],
    },
  );
  const module = await run(code, { ...runtime, baseUrl: import.meta.url });
  const Content = module.default;
  return { html: renderToStaticMarkup(<Content components={{ Callout }} />), exports: module };
}

export async function compileProgram(source: string, options: { remarkPlugins?: PluggableList; path?: string } = {}) {
  return String(
    await compile(
      { value: source, path: options.path ?? '/repo/docs/page.mdx' },
      { remarkPlugins: options.remarkPlugins ?? [] },
    ),
  );
}
