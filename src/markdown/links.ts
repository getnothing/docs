import { existsSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

import type { Link, Root } from 'mdast';
import { visit } from 'unist-util-visit';
import type { VFile } from 'vfile';

import { localeRoute, splitRoute, type Locale, type LocaleSetup } from '../i18n/locales.ts';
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
  /**
   * The site's locales. A page's links to other pages lead to their version in the page's own locale, translated or
   * not; a link to a translation that does not exist leads to that page in the locale too.
   */
  locales?: LocaleSetup;
}

/** The locale of a content file: the first folder under `contentDir` when it names another locale. */
function localeOf(options: LinkOptions, file: string): Locale | null {
  if (!options.locales || !options.contentDir) return null;
  const first = relative(options.contentDir, file).split(sep)[0];
  const { locales, defaultLocale } = options.locales;
  return locales.find((locale) => locale !== defaultLocale && locale === first) ?? defaultLocale;
}

/** The route of the page in `file`, or of the page it would translate, in `locale`. */
function pageRoute(options: LinkOptions, file: string, locale: Locale | null): string | undefined {
  const { locales } = options;
  let route = options.routesByFile.get(file);
  if (!locales || locale === null || !options.contentDir) return route;
  const fileLocale = localeOf(options, file);
  if (route === undefined && fileLocale !== null && fileLocale !== locales.defaultLocale) {
    route = options.routesByFile.get(join(options.contentDir, relative(join(options.contentDir, fileLocale), file)));
  }
  return route === undefined ? undefined : localeRoute(locales, splitRoute(locales, route).key, locale);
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
    const locale = localeOf(options, file.path);
    const routes = new Set(options.routesByFile.values());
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
      const route = pageRoute(options, target, locale);
      if (rootRelative && route === undefined) {
        // A default-locale route written as such (`/guides/`) also leads to the page in the reader's locale.
        const { locales } = options;
        const local =
          locales && locale !== null && routes.has(path) && splitRoute(locales, path).locale === locales.defaultLocale
            ? localeRoute(locales, path, locale)
            : null;
        node.url = withBase(options.base, local === null ? url : local + (hash ?? ''));
        return;
      }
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
