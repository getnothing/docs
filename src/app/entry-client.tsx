import 'virtual:nothing-docs/styles';
import { hydrateRoot } from 'react-dom/client';
import { icons } from 'virtual:nothing-docs/icons';
import { routes } from 'virtual:nothing-docs/routes';
import site from 'virtual:nothing-docs/site';

import { App } from './App.tsx';
import { NOT_FOUND } from './site-data.ts';

function readRoute(): string {
  try {
    const route: unknown = JSON.parse(document.getElementById('nd-route')?.textContent ?? '');
    return typeof route === 'string' && Object.hasOwn(routes, route) ? route : NOT_FOUND.route;
  } catch {
    return NOT_FOUND.route;
  }
}

async function start() {
  const root = document.getElementById('nd-root');
  const route = readRoute();
  const load = routes[route];
  if (!root || !load) return;
  const module = await load();
  hydrateRoot(
    root,
    <App site={site} route={route} Page={module.default} pageProps={{}} toc={module.toc ?? []} icons={icons} />,
  );
}

void start();
