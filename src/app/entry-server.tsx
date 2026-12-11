import { prerenderToNodeStream } from 'react-dom/static';
import { icons } from 'virtual:nothing-docs/icons';
import { routes } from 'virtual:nothing-docs/routes';
import site from 'virtual:nothing-docs/site';

import type { TocItem } from '../config/types.ts';
import { localeHead, type LocaleHead } from '../i18n/head.ts';
import { localeRoute, splitRoute } from '../i18n/locales.ts';
import { App } from './App.tsx';
import { localize } from './localize.ts';
import type { PageModule } from './page-module.ts';
import { NOT_FOUND } from './site-data.ts';

export interface RenderResult {
  html: string;
  toc: TocItem[];
  status: 200 | 404;
  /** The route rendered: the requested one, or `/404/`. */
  route: string;
  title: string;
  description: string | null;
  /** `<html lang>`, canonical URL, `hreflang` alternates and `og:locale`. */
  locale: LocaleHead;
}

export { site };
export const routeList = Object.keys(routes);

/** Renders a route to HTML, waiting for every lazy part (icons, page modules) so the markup is complete. */
export async function render(requested: string): Promise<RenderResult> {
  const known =
    !site.pages.some((page) => page.route === requested && page.kind === 'not-found') &&
    Object.hasOwn(routes, requested);
  let route = requested;
  if (!known) {
    // An unknown URL under a locale's prefix gets that locale's 404.
    const localNotFound = localeRoute(site.config, NOT_FOUND.route, splitRoute(site.config, requested).locale);
    route = Object.hasOwn(routes, localNotFound) ? localNotFound : NOT_FOUND.route;
  }
  const load = routes[route];
  const module: PageModule = load ? await load() : { default: () => null };
  const toc = module.toc ?? [];
  const { prelude } = await prerenderToNodeStream(
    <App site={site} route={route} Page={module.default} pageProps={{}} toc={toc} icons={icons} />,
  );
  let html = '';
  for await (const chunk of prelude) html += String(chunk);
  const page = site.pages.find((entry) => entry.route === route) ?? NOT_FOUND;
  const { config } = localize(site, page.locale);
  const title = page.kind === 'home' ? `${config.title} — ${config.tagline}` : `${page.title} · ${config.title}`;
  return {
    html,
    toc,
    status: known ? 200 : 404,
    route,
    title,
    description: page.kind === 'home' ? config.tagline : page.description,
    locale: localeHead(site, page),
  };
}
