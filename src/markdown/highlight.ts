import { codeToHtml } from 'shiki';

import { SHIKI_THEMES } from './pipeline.ts';

/** Code highlighted like a Markdown fence: the `<code>` element's HTML, colours as `--shiki-light` / `--shiki-dark`. */
export async function highlight(code: string, lang: string): Promise<string> {
  const html = await codeToHtml(code, { lang, themes: SHIKI_THEMES, defaultColor: false });
  return /<pre[^>]*>([\s\S]*)<\/pre>/.exec(html)?.[1] ?? '';
}
