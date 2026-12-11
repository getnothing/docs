import type { ProjectId, ResolvedConfig } from '../config/types.ts';
import type { SidebarNode } from '../content/navigation.ts';
import type { PageEntry } from '../content/routes.ts';

export type SitePage = Pick<PageEntry, 'route' | 'kind' | 'title' | 'description' | 'editUrl' | 'updated'>;

/** Everything the site shell needs, serialised once per build (`virtual:nothing-docs/site`). */
export interface SiteData {
  config: Omit<ResolvedConfig, 'pages' | 'root'>;
  sidebar: SidebarNode[];
  pages: SitePage[];
  versions: Partial<Record<ProjectId, string>>;
  iconCount: number;
}

export const NOT_FOUND: SitePage = {
  route: '/404/',
  kind: 'not-found',
  title: 'Page not found',
  description: null,
  editUrl: null,
  updated: null,
};
