import type { ProjectId, ResolvedConfig } from '../config/types.ts';
import type { SidebarNode } from '../content/navigation.ts';
import type { PageEntry } from '../content/routes.ts';
import type { Locale } from '../i18n/locales.ts';

export type SitePage = Pick<
  PageEntry,
  'route' | 'locale' | 'key' | 'translated' | 'kind' | 'title' | 'description' | 'editUrl' | 'updated'
>;

/** Everything the site shell needs, serialised once per build (`virtual:nothing-docs/site`). */
export interface SiteData {
  config: Omit<ResolvedConfig, 'pages' | 'root'>;
  /** The sidebar of the default locale, or of the page's locale once `localize`d. */
  sidebar: SidebarNode[];
  /** Every locale's sidebar. */
  sidebars: Partial<Record<Locale, SidebarNode[]>>;
  /** The pages of every locale. */
  pages: SitePage[];
  versions: Partial<Record<ProjectId, string>>;
  iconCount: number;
}

export const NOT_FOUND: SitePage = {
  route: '/404/',
  locale: 'en',
  key: '/404/',
  translated: true,
  kind: 'not-found',
  title: 'Page not found',
  description: null,
  editUrl: null,
  updated: null,
};
