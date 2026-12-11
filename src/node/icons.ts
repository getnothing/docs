import { readFile } from 'node:fs/promises';

import type { ResolvedConfig } from '../config/types.ts';
import { faviconSvg } from './brand.ts';
import { ICON_FILES, webManifest } from './files.ts';
import { svgToPng } from './og-image.ts';

/**
 * The favicon in SVG and PNG, the Apple touch icon, the manifest's icons and the manifest itself, by output path:
 * from `seo.favicon`, or the getnothing mark on the project's faceplate.
 */
export async function siteIcons(
  config: Pick<ResolvedConfig, 'title' | 'tagline' | 'base' | 'accent' | 'accentForeground' | 'seo'>,
  background: string,
): Promise<Map<string, string | Buffer>> {
  const custom = config.seo.favicon === null ? null : await readFile(config.seo.favicon, 'utf8');
  const svg = custom ?? faviconSvg(config.accent, config.accentForeground);
  const touch = custom ?? faviconSvg(config.accent, config.accentForeground, { square: true });
  return new Map<string, string | Buffer>([
    [ICON_FILES.svg, svg],
    [ICON_FILES.png32, svgToPng(svg, 32)],
    [ICON_FILES.apple, svgToPng(touch, 180)],
    [ICON_FILES.png192, svgToPng(svg, 192)],
    [ICON_FILES.png512, svgToPng(svg, 512)],
    ['site.webmanifest', webManifest(config, background)],
  ]);
}
