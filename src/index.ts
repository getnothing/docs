export { defineConfig } from './config/define-config.ts';
export type {
  DocsConfig,
  GeneratedPage,
  HomeAction,
  HomeConfig,
  HomeFeature,
  NavLink,
  ProjectId,
  ResolvedConfig,
  SidebarGroup,
  ThemeName,
  TocItem,
} from './config/types.ts';
export { normalizeBase, withBase, isExternal } from './url.ts';
