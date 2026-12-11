import { readFileSync, watch } from 'node:fs';
import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, resolve } from 'node:path';

import { createServer, type ViteDevServer } from 'vite';

import type { RenderResult } from '../app/entry-server.tsx';
import { CONFIG_FILE, loadConfig } from '../config/load.ts';
import { resolveConfig } from '../config/resolve.ts';
import type { Locale, ResolvedConfig } from '../config/types.ts';
import { documentsFromHtml, serializeIndex } from '../search/documents.ts';
import { ICON_FILES, searchIndexFile } from './files.ts';
import { basicHead, shell } from './html.ts';
import { siteIcons } from './icons.ts';
import { packageFile } from './paths.ts';
import { themeBackground } from './theme-colors.ts';
import { createViteConfig } from './vite-config.ts';

interface EntryServer {
  render(route: string): Promise<RenderResult>;
  routeList: string[];
}

function isEntryServer(value: unknown): value is EntryServer {
  return typeof value === 'object' && value !== null && 'render' in value && 'routeList' in value;
}

export interface DevServer {
  url: string;
  close(): Promise<void>;
}

const ICON_TYPES: Record<string, string> = { svg: 'image/svg+xml', png: 'image/png' };
const ICON_PATHS = new Set<string>([...Object.values(ICON_FILES), 'site.webmanifest']);
const iconType = (path: string) => ICON_TYPES[path.split('.').at(-1) ?? ''] ?? 'application/manifest+json';

/** Serves a site with Vite: every page rendered on request, content and config edits reload the browser. */
export async function dev(options: { root: string; port?: number }): Promise<DevServer> {
  const root = resolve(options.root);
  const http = createHttpServer();
  let config: ResolvedConfig;
  let vite: ViteDevServer;

  const entry = async (): Promise<EntryServer> => {
    const module = await vite.ssrLoadModule(packageFile('app/entry-server'));
    if (!isEntryServer(module)) throw new Error('@getnothing/docs: the server entry has no render()');
    return module;
  };

  const page = async (url: URL, response: ServerResponse) => {
    const route = `/${decodeURIComponent(url.pathname).slice(config.base.length)}`;
    const result = await (await entry()).render(route);
    const html = shell({
      lang: result.locale.lang,
      head: basicHead(result.title, result.description),
      base: config.base,
      theme: config.theme,
      accent: config.accent,
      accentForeground: config.accentForeground,
      background: await themeBackground(config.theme),
      css: [],
      preload: [],
      fonts: [],
      entry: `${config.base}@fs${packageFile('app/entry-client')}`,
      route: result.route,
      body: result.html,
    });
    response.statusCode = result.status;
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(await vite.transformIndexHtml(url.pathname, html));
  };

  // The index is built from rendered pages at build time; in dev it is rebuilt on each request, for one locale.
  const searchIndex = async (locale: Locale, response: ServerResponse) => {
    const server = await entry();
    const documents = [];
    for (const route of server.routeList) {
      const result = await server.render(route);
      if (result.status === 200 && result.locale.lang === locale)
        documents.push(...documentsFromHtml({ route, title: result.title }, result.html));
    }
    response.setHeader('Content-Type', 'application/json');
    response.end(serializeIndex(documents));
  };

  const handle = async (request: IncomingMessage, response: ServerResponse) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    if (!url.pathname.startsWith(config.base)) {
      response.statusCode = url.pathname === config.base.slice(0, -1) ? 301 : 404;
      response.setHeader('Location', config.base);
      response.end(`This site is served under ${config.base}`);
      return;
    }
    const index = config.locales.find((locale) => url.pathname === config.base + searchIndexFile(config, locale));
    if (index !== undefined) return searchIndex(index, response);
    const file = url.pathname.slice(config.base.length);
    const icon = ICON_PATHS.has(file)
      ? (await siteIcons(config, (await themeBackground(config.theme)).light)).get(file)
      : undefined;
    if (icon !== undefined) {
      response.setHeader('Content-Type', iconType(url.pathname));
      response.end(icon);
      return;
    }
    if (!url.pathname.endsWith('/') && !extname(url.pathname)) {
      response.statusCode = 301;
      response.setHeader('Location', `${url.pathname}/${url.search}`);
      response.end();
      return;
    }
    return page(url, response);
  };

  const start = async (next: ResolvedConfig) => {
    const server = await createServer({
      ...createViteConfig(next, 'dev'),
      server: { middlewareMode: true, hmr: { server: http } },
    });
    config = next;
    vite = server;
  };

  // The new config is loaded before the running server is closed: a typo keeps the site up until it is fixed.
  let restarting = Promise.resolve();
  const restart = () => {
    restarting = restarting.then(async () => {
      try {
        const next = await resolveConfig(root, await loadConfig(root));
        // Requests keep going to the old server until the new one is ready.
        const previous = vite;
        await start(next);
        await previous.close();
        vite.config.logger.info('docs.config.ts changed: restarted', { timestamp: true });
      } catch (error) {
        console.error(`docs.config.ts: ${error instanceof Error ? error.message : String(error)}`);
      }
    });
  };

  http.on('request', (request: IncomingMessage, response: ServerResponse) => {
    vite.middlewares(request, response, () => {
      handle(request, response).catch((error: unknown) => {
        if (error instanceof Error) vite.ssrFixStacktrace(error);
        console.error(error);
        response.statusCode = 500;
        response.setHeader('Content-Type', 'text/plain; charset=utf-8');
        response.end(error instanceof Error ? (error.stack ?? error.message) : String(error));
      });
    });
  });

  const configFile = resolve(root, CONFIG_FILE);
  const readSource = () => {
    try {
      return readFileSync(configFile, 'utf8');
    } catch {
      return null;
    }
  };
  let source = readSource();
  const initial = await resolveConfig(root, await loadConfig(root));
  await start(initial);
  const { base } = initial;
  // Outside Vite, so it outlives every restart; the folder, not the file, so editors that replace the file are seen.
  let pending: ReturnType<typeof setTimeout> | undefined;
  const configWatcher = watch(root, (_event, name) => {
    if (name !== CONFIG_FILE) return;
    clearTimeout(pending);
    pending = setTimeout(() => {
      // Watchers also report writes that change nothing, or that happened just before they started.
      const next = readSource();
      if (next === source) return;
      source = next;
      restart();
    }, 100);
  });
  const port = options.port ?? 5173;
  await new Promise<void>((resolveListen, reject) => {
    http.once('error', reject);
    http.listen(port, () => resolveListen());
  });
  const address = http.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;
  return {
    url: `http://localhost:${actualPort}${base}`,
    close: async () => {
      configWatcher.close();
      clearTimeout(pending);
      await restarting;
      await vite.close();
      await new Promise<void>((resolveClose) => http.close(() => resolveClose()));
    },
  };
}
