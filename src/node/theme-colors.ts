import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

import type { ThemeName } from '../config/types.ts';

const require = createRequire(import.meta.url);

/** The page background of a nothing ui theme in each colour mode, read from the theme's tokens. */
export async function themeBackground(theme: ThemeName): Promise<{ light: string; dark: string }> {
  const file = require.resolve(`@getnothing/ui/themes/${theme}.json`);
  const parsed: unknown = JSON.parse(await readFile(file, 'utf8'));
  const tokens =
    typeof parsed === 'object' && parsed !== null && 'tokens' in parsed && typeof parsed.tokens === 'object'
      ? parsed.tokens
      : null;
  const background = tokens !== null && 'background' in tokens ? tokens.background : undefined;
  if (typeof background !== 'string') throw new Error(`${file} has no background token`);
  const pair = /^light-dark\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)$/.exec(background);
  return pair ? { light: pair[1] ?? background, dark: pair[2] ?? background } : { light: background, dark: background };
}
