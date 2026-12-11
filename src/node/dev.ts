import { createServer as createHttpServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, resolve } from 'node:path';

import { createServer, type ViteDevServer } from 'vite';

import type { RenderResult } from '../app/entry-server.tsx';
import { CONFIG_FILE, loadConfig } from '../config/load.ts';
import { resolveConfig } from '../config/resolve.ts';
import type { ResolvedConfig } from '../config/types.ts';
import { documentsFromHtml, serializeIndex } from '../search/documents.ts';
import { shell } from './html.ts';
import { packageFile } from './paths.ts';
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
      lang: 'en',
      title: result.title,
      description: result.description,
      base: config.base,
      theme: config.theme,
      accent: config.accent,
      css: [],
      preload: [],
      entry: `${config.base}@fs${packageFile('app/entry-client')}`,
      route: result.route,
      body: result.html,
    });
    response.statusCode = result.status;
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(await vite.transformIndexHtml(url.pathname, html));
  };

  // The index is built from rendered pages at build time; in dev it is rebuilt on each request.
  const searchIndex = async (response: ServerResponse) => {
    const server = await entry();
    const documents = [];
    for (const route of server.routeList) {
      const result = await server.render(route);
      if (result.status === 200) documents.push(...documentsFromHtml({ route, title: result.title }, result.html));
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
    if (url.pathname === `${config.base}search-index.json`) return searchIndex(response);
    if (!url.pathname.endsWith('/') && !extname(url.pathname)) {
      response.statusCode = 301;
      response.setHeader('Location', `${url.pathname}/${url.search}`);
      response.end();
      return;
    }
    return page(url, response);
  };

  const start = async (): Promise<ResolvedConfig> => {
    config = await resolveConfig(root, await loadConfig(root));
    vite = await createServer({
      ...createViteConfig(config, 'dev'),
      server: { middlewareMode: true, hmr: { server: http } },
    });
    const configFile = join(root, CONFIG_FILE);
    vite.watcher.add(configFile);
    vite.watcher.on('change', (file) => {
      if (file === configFile) void restart();
    });
    return config;
  };

  const restart = async () => {
    await vite.close();
    try {
      await start();
      vite.config.logger.info('docs.config.ts changed: restarted', { timestamp: true });
    } catch (error) {
      console.error(error);
    }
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

  const { base } = await start();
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
      await vite.close();
      await new Promise<void>((resolveClose) => http.close(() => resolveClose()));
    },
  };
}
