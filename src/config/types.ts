import type { IconName } from '@getnothing/icons/dynamic';

export type ProjectId =
  | 'ui'
  | 'icons'
  | 'config'
  | 'cli'
  | 'mcp'
  | 'storybook'
  | 'docs'
  | 'skills'
  | 'readme'
  | 'website'
  | 'boilerplate'
  | 'monorepo';

export type ThemeName = 'site' | 'neutral' | 'editorial' | 'neo-brutalist';

/** A header link. `href` is relative to the site's base unless it is an external URL. */
export interface NavLink {
  label: string;
  href: string;
}

export interface HomeAction {
  label: string;
  href: string;
  variant?: 'primary' | 'secondary';
}

export interface HomeFeature {
  title: string;
  description: string;
  /** A `@getnothing/icons` name, e.g. `'palette'`. */
  icon?: IconName;
}

export interface HomeConfig {
  /** Shown with a copy button, e.g. `'pnpm add @getnothing/ui'`. */
  install?: string;
  actions?: HomeAction[];
  features?: HomeFeature[];
  /** Module path (from the repository root) whose default export is rendered under the hero. */
  demo?: string;
  /** Org landing: a grid of every getnothing project. */
  projectGrid?: boolean;
}

/** An explicit sidebar group: a label and the routes it lists, in order. */
export interface SidebarGroup {
  label: string;
  items: string[];
}

export interface TocItem {
  id: string;
  text: string;
  depth: 2 | 3;
}

/** A page produced by code instead of a Markdown file. */
export interface GeneratedPage {
  route: string;
  title: string;
  description?: string;
  /** Path from the repository root; its default export is the page component. */
  module: string;
  /** Each path (from the root) is imported as a namespace and passed to the page as the prop of that name. */
  imports?: Record<string, string>;
  /** JSON-serialisable props passed to the page. */
  props?: Record<string, unknown>;
  sidebar?: { group?: string; order?: number; label?: string } | false;
  toc?: TocItem[];
  /** Path from the root of the file an "Edit on GitHub" link should open. */
  editPath?: string;
}

/** What `pages()` receives. */
export interface PagesContext {
  /** The repository root. */
  root: string;
  /**
   * Highlights code with the site's Shiki themes, as Markdown code fences are. Returns the `<code>` element's HTML,
   * for `<CodeBlock className="shiki" dangerouslySetInnerHTML={{ __html }} />`.
   */
  highlight: (code: string, lang: string) => Promise<string>;
}

export interface DocsConfig {
  /** Id in the project switcher; marks the current project. */
  project: ProjectId;
  title: string;
  tagline: string;
  /** `owner/name` on GitHub. */
  repo: `${string}/${string}`;
  /** A literal version, or a package.json to read it from. */
  version?: string | { from: string };
  theme?: ThemeName;
  /** Overrides `--nt-primary`. */
  accent?: string;
  /** Markdown / MDX folder (default `'docs'`); `false` for a home-only site. */
  contentDir?: string | false;
  /** Home page from config (default `{}`); `false` when `/` comes from `<contentDir>/index`. */
  home?: HomeConfig | false;
  nav?: NavLink[];
  sidebar?: 'auto' | SidebarGroup[];
  /** Rendered at `/changelog/`. */
  changelog?: string;
  pages?: (context: PagesContext) => GeneratedPage[] | Promise<GeneratedPage[]>;
  /** Copied into the output as is; a collision with a generated file fails the build. */
  static?: Array<{ from: string; to: string }>;
  /** Write `llms.txt` (default `true`). */
  llms?: boolean;
  /** Branch of "Edit on GitHub" links (default `'main'`). */
  editBranch?: string;
  /** Origin used for absolute URLs (default `'https://getnothing.github.io'`). */
  siteUrl?: string;
}

export interface ResolvedConfig {
  root: string;
  base: string;
  project: ProjectId;
  title: string;
  tagline: string;
  repo: `${string}/${string}`;
  repoUrl: string;
  version: string | null;
  theme: ThemeName;
  accent: string | null;
  /** Absolute path, or `null` for a home-only site. */
  contentDir: string | null;
  home: HomeConfig | null;
  nav: NavLink[];
  sidebar: 'auto' | SidebarGroup[];
  changelog: string | null;
  pages: NonNullable<DocsConfig['pages']> | null;
  /** `from` is absolute. */
  static: Array<{ from: string; to: string }>;
  llms: boolean;
  editBranch: string;
  siteUrl: string;
}
