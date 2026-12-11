import { pathToFileURL } from 'node:url';

import type { RenderResult } from '../app/entry-server.tsx';

export interface ServerEntry {
  render(route: string): Promise<RenderResult>;
  routeList: string[];
}

function isServerEntry(value: unknown): value is ServerEntry {
  return typeof value === 'object' && value !== null && 'render' in value && 'routeList' in value;
}

/** Imports the SSR bundle written by the Vite server build. */
export async function loadServerEntry(file: string): Promise<ServerEntry> {
  // No cache-busting query: the bundle's chunks import the entry by its plain URL, and a second copy of it would
  // carry a second React. Each site builds into its own directory.
  const module: unknown = await import(pathToFileURL(file).href);
  if (!isServerEntry(module)) throw new Error(`${file} is not a nothing-docs server entry`);
  return module;
}

export interface ManifestChunk {
  file: string;
  isEntry?: boolean;
  isDynamicEntry?: boolean;
  imports?: string[];
  dynamicImports?: string[];
  css?: string[];
}

export function isManifest(value: unknown): value is Record<string, ManifestChunk> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).every((chunk: unknown) => typeof chunk === 'object' && chunk !== null && 'file' in chunk)
  );
}

/** The client entry's script, its statically imported chunks (preloaded) and every stylesheet a page may need. */
export function entryAssets(
  manifest: Record<string, ManifestChunk>,
  base: string,
): { entry: string; css: string[]; preload: string[] } {
  const entry = Object.values(manifest).find((chunk) => chunk.isEntry);
  if (!entry) throw new Error('the client build has no entry chunk');
  const css = new Set<string>();
  const preload = new Set<string>();
  const seen = new Set<ManifestChunk>();
  // Styles come from every chunk a page may load, dynamic ones included (page modules, demos): linked in the HTML,
  // they paint with the prerendered markup instead of after hydration. Scripts are preloaded for static imports only.
  const visit = (chunk: ManifestChunk, isStatic: boolean) => {
    if (seen.has(chunk)) return;
    seen.add(chunk);
    for (const file of chunk.css ?? []) css.add(base + file);
    for (const key of chunk.imports ?? []) {
      const imported = manifest[key];
      if (!imported) continue;
      if (isStatic) preload.add(base + imported.file);
      visit(imported, isStatic);
    }
    for (const key of chunk.dynamicImports ?? []) {
      const imported = manifest[key];
      if (imported) visit(imported, false);
    }
  };
  visit(entry, true);
  return { entry: base + entry.file, css: [...css], preload: [...preload] };
}
