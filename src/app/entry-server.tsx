import { prerenderToNodeStream } from 'react-dom/static';
import { icons } from 'virtual:nothing-docs/icons';
import { routes } from 'virtual:nothing-docs/routes';
import site from 'virtual:nothing-docs/site';

import type { TocItem } from '../config/types.ts';
import { App } from './App.tsx';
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
}

export { site };
export const routeList = Object.keys(routes);

/** Renders a route to HTML, waiting for every lazy part (icons, page modules) so the markup is complete. */
export async function render(requested: string): Promise<RenderResult> {
  const known = requested !== NOT_FOUND.route && Object.hasOwn(routes, requested);
  const route = known ? requested : NOT_FOUND.route;
  const load = routes[route];
  const module: PageModule = load ? await load() : { default: () => null };
  const toc = module.toc ?? [];
  const { prelude } = await prerenderToNodeStream(
    <App site={site} route={route} Page={module.default} pageProps={{}} toc={toc} icons={icons} />,
  );
  let html = '';
  for await (const chunk of prelude) html += String(chunk);
  const page = site.pages.find((entry) => entry.route === route) ?? NOT_FOUND;
  const title =
    page.kind === 'home' ? `${site.config.title} — ${site.config.tagline}` : `${page.title} · ${site.config.title}`;
  return {
    html,
    toc,
    status: known ? 200 : 404,
    route,
    title,
    description: page.kind === 'home' ? site.config.tagline : page.description,
  };
}
