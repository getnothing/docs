# @getnothing/docs

## 0.5.0

### Minor Changes

- 9ad7c36: Every page is ready for search engines and link previews, in its own language: a short title and a description (frontmatter `seo`, config `seo`, `translations.<locale>.seo` for the other languages' homes), one canonical URL, Open Graph and Twitter card tags with a preview image rendered per translated page in the project's colour and the page's language, JSON-LD (WebSite and SoftwareSourceCode on the home, BreadcrumbList and TechArticle on doc pages), robots meta, favicons and a web manifest. The build also writes robots.txt, an Atom feed of the changelog (changelog.xml) and a sitemap with last commit dates, preloads the site font with metric-matched fallbacks, sizes and lazy-loads Markdown images, opens the search from `?q=`, and warns about long titles, missing, short or duplicate descriptions, heading levels, missing alt text and vague link names.
  
  `scripts/lighthouse.ts` gates a built site: SEO, Accessibility and Best Practices scores and a Performance floor, CLS and per-site byte budgets fail it; the Performance target, LCP and TBT are reported in the job summary. Every number is in its `THRESHOLDS` (`--thresholds` prints them).

## 0.4.0

### Minor Changes

- d462db0: Generated pages can be translated: `pages()` receives `locales` and `defaultLocale`, and a page returned with `locale: 'fr'` is the French version of the page on the same `route`, served at `/fr/<route>/` as a translation (its own props, title, description, sidebar group and table of contents). `nothing-docs i18n` lists, for each language, the pages not translated yet and the translations older than their original (by the last commit of each file, the `editPath` for a generated page); it exits with 0, or 1 under `--strict`, and writes warning annotations and a step summary under GitHub Actions. The project switcher and the org landing describe each project in the reader's language and link to its site in that language (`projectHref`). This site, its home and its demo now read in English, French and Spanish.

## 0.3.1

### Patch Changes

- 825ab4c: Add nothing charts to the projects: the switcher, the org landing and the charts.getnothing.dev origin.

## 0.3.0

### Minor Changes

- 2df1e1d: Sites in English, French and Spanish. `locales: ['en', 'fr', 'es']` (and `defaultLocale`, `'en'` by default) prerenders every page in every language: `<contentDir>/fr/<page>.mdx` is the French translation, served at `/fr/<page>/`, and a page without one shows the English content with a "not translated yet" notice, links that stay in the reader's language and a `canonical` to the English page. Every page gets `<html lang>`, a canonical URL, `hreflang` alternates with `x-default`, `og:locale` and `og:locale:alternate`; the sitemap lists each translation with its `xhtml:link` alternates, and each language has its own search index and `llms.txt`. The header gains a language switcher (links to the current page in each language, no redirect). The shell's strings come from a typed dictionary per language, and dates and numbers are formatted with `Intl`. `translations` gives the config's own text (title, tagline, nav, home) in each language.

## 0.2.6

### Patch Changes

- d618d05: Sites move to getnothing.dev: the project switcher and org landing link `https://<project>.getnothing.dev/` (the landing at `https://getnothing.dev/`), `siteUrl` defaults to the project's own origin, and the footer links `https://docs.getnothing.dev/`.

## 0.2.5

### Patch Changes

- 8069912: Depend on @getnothing/ui `>=0.11.0 <1` and @getnothing/icons `>=0.1.0 <1` instead of `workspace:^`, so the package installs outside the monorepo and accepts their next 0.x minors.

## 0.2.4

### Patch Changes

- 16c42f3: Calmer quotes (a hairline rule instead of a thick side bar), a smoother marker scale, one 2 px radius for small ticks and an 11 px floor for micro labels.

## 0.2.3

### Patch Changes

- 992b5f8: Export the project list, their colours and the contrast helpers, for site demos such as the org landing's switchboard.

## 0.2.2

### Patch Changes

- d8a013e: Keep the search button named on phones, stop a long install command from widening the hero, and label each options table on the configuration page. The docs site's home runs a docs.config console.

## 0.2.1

### Patch Changes

- ed2c3a2: Link the styles of page and demo modules in the prerendered HTML so they paint before hydration, shorten a long title in the phone header instead of overflowing, and give the monorepo its own colour.

## 0.2.0

### Minor Changes

- 397bdda: Redesign the shell as a field manual: the home runs the project's demo in a device framed in the project's colour, with numbered parts, a spec sheet and the docs' contents; doc pages get breadcrumbs and a calmer reading column. New options: a per-project accent with a contrasted ink, a project stylesheet, home specs and contents.

## 0.1.5

### Patch Changes

- 0f5a557: The org landing renders inline code in project descriptions; docs and the landing are listed as live

## 0.1.4

### Patch Changes

- 728c99e: Sites without React of their own build with the React of docs; comments in dark code blocks reach a 4.5:1 contrast

## 0.1.3

### Patch Changes

- 3917b9f: Sites can import the getnothing packages @getnothing/docs depends on (ui, icons) without depending on them

## 0.1.2

### Patch Changes

- 09bae4f: Every table's scroll region is named after its section, uniquely; TableScroll is available in MDX

## 0.1.1

### Patch Changes

- b74654e: Generated pages can import @getnothing/docs and highlight code; code blocks and tables are keyboard scrollable; repeated builds in one process load a fresh server bundle

## 0.1.0

### Minor Changes

- 5afef2a: Add @getnothing/docs: Markdown and MDX documentation sites, prerendered with React 19, with search, generated pages and the getnothing layout
