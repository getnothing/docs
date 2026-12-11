import { existsSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';

import type { Link, Root } from 'mdast';
import { visit } from 'unist-util-visit';
import type { VFile } from 'vfile';

import { isExternal, withBase } from '../url.ts';

export interface LinkOptions {
  /** Absolute source file → route, for every page of the site. */
  routesByFile: Map<string, string>;
  repoRoot: string;
  repoUrl: string;
  branch: string;
  base: string;
  /** Root-relative links to source files (`/guides/setup.md`) resolve from here. */
  contentDir: string | null;
}

/**
 * Relative links to pages become routes under the base; relative links to other files of the repository become
 * GitHub URLs. Root-relative links are relative to the site, like `nav` in the config: they get the base. Links to
 * missing files are left as written: the build's link check reports them.
 */
export function remarkLinks(options: LinkOptions) {
  return (tree: Root, file: VFile) => {
    if (!file.path) return;
    const from = dirname(file.path);
    visit(tree, 'link', (node: Link) => {
      const url = node.url;
      if (url === '' || isExternal(url) || url.startsWith('#')) return;
      const [path = '', hash] = url.split(/(?=#)/, 2);
      const rootRelative = url.startsWith('/');
      let target: string;
      try {
        target = rootRelative
          ? resolve(options.contentDir ?? options.repoRoot, `.${decodeURI(path)}`)
          : resolve(from, decodeURI(path));
      } catch {
        return;
      }
      if (rootRelative && !options.routesByFile.has(target)) {
        node.url = withBase(options.base, url);
        return;
      }
      const route = options.routesByFile.get(target);
      if (route !== undefined) {
        node.url = withBase(options.base, route) + (hash ?? '');
        return;
      }
      const inRepo = relative(options.repoRoot, target);
      if (inRepo.startsWith('..') || isAbsolute(inRepo) || !existsSync(target)) return;
      node.url = `${options.repoUrl}/blob/${options.branch}/${inRepo.split(sep).join('/')}${hash ?? ''}`;
    });
  };
}
