import type { IconName } from '@getnothing/icons/dynamic';

import type { SeoOverrides } from '../content/frontmatter.ts';
import type { Locale } from '../i18n/locales.ts';

export type { Locale } from '../i18n/locales.ts';
export type { SeoOverrides };

export type ProjectId =
  | 'ui'
  | 'icons'
  | 'charts'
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
  /**
   * The page's language (default: `defaultLocale`). A page in another locale is the translation of the default
   * locale's page on the same `route`, served under that locale's prefix.
   */
  locale?: Locale;
  /** `<title>` and meta description for search results and link previews, when they differ from the page's. */
  seo?: SeoOverrides;
}

/** How the site appears in search results and link previews. */
export interface SeoConfig {
  /**
   * The home's `<title>`, 60 characters at most: `'<title> — <short claim>'`. Default: `'<title> — <tagline>'` when
   * it fits, else the title alone.
   */
  title?: string;
  /** The home's meta description, 70 to 160 characters (default: the tagline). */
  description?: string;
  /** Render an Open Graph image for every page at build time (default `true`). */
  images?: boolean;
  /** An SVG favicon, path from the root (default: the getnothing mark on the project's faceplate). */
  favicon?: string;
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
  /** The site's languages, the default one first: return a page per language it is translated into. */
  locales: Locale[];
  defaultLocale: Locale;
}

/**
 * The config's own text in another language. A language's home counts as translated once it has an entry; what an
 * entry leaves out keeps the default language's value.
 */
export interface SiteTranslation {
  title?: string;
  tagline?: string;
  /** Replaces `nav`; links to pages are sent to the same page in this language. */
  nav?: NavLink[];
  /** Replace the home's lists of the same name; `features` must keep their order, the demo's parts follow it. */
  home?: Pick<HomeConfig, 'actions' | 'features' | 'specs'>;
  /** The home's `<title>` and meta description in this language (`seo.title`, `seo.description`). */
  seo?: Pick<SeoConfig, 'title' | 'description'>;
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
  /**
   * The site's languages (default `['en']`). The default one is served at `/`, each other under `/<locale>/`, from
   * `<contentDir>/<locale>/`; a page without a translation shows the default language's with a notice.
   */
  locales?: Locale[];
  /** The language served at `/`, and shown where a page has no translation (default `'en'`). */
  defaultLocale?: Locale;
  /** The config's text (title, tagline, nav, home) in the other languages. */
  translations?: Partial<Record<Locale, SiteTranslation>>;
  /** Titles, descriptions, link previews and favicon. */
  seo?: SeoConfig;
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
  /** The default locale first. */
  locales: Locale[];
  defaultLocale: Locale;
  translations: Partial<Record<Locale, SiteTranslation>>;
  /** `favicon` is absolute, or `null` for the generated mark. */
  seo: { title: string | null; description: string | null; images: boolean; favicon: string | null };
}
