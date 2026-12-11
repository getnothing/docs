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

/** A line of the home's spec sheet: real figures only, e.g. `{ label: 'Icons', value: '1,512' }`. */
export interface HomeSpec {
  label: string;
  value: string;
}

export interface HomeConfig {
  /** Shown with a copy button, e.g. `'pnpm add @getnothing/ui'`. */
  install?: string;
  actions?: HomeAction[];
  /**
   * The parts legend, numbered from 1. An element of the demo marked `data-nd-part="<n>"` carries the same number,
   * and the two light up together.
   */
  features?: HomeFeature[];
  /** Module path (from the repository root) whose default export runs live in the hero's device. */
  demo?: string;
  specs?: HomeSpec[];
  /** The docs' table of contents under the hero (default `true` when the site has docs). */
  contents?: boolean;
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
  /**
   * The project's faceplate colour (hex): the home's device, the active marks of the shell. Defaults to the project's
   * colour; the ink on it is picked for contrast. Buttons and links keep the theme's `--nt-primary`.
   */
  accent?: string;
  /** A stylesheet (path from the root) loaded after the shell's, for the project's own rules. */
  css?: string;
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
  /** Origin used for absolute URLs (default: the project's site, `https://<project>.getnothing.dev`). */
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
  accent: string;
  /** `#ffffff` or `#0b0c0e`, whichever reads best on `accent`. */
  accentForeground: string;
  /** Absolute path, or `null`. */
  css: string | null;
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
