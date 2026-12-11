# Decisions

## ADR-001: Vite and React prerendering, not Next.js or Docusaurus

**Status:** accepted, 2026-12-11.

**Context.** Every getnothing project needs a documentation site on GitHub Pages, in the same layout, built with
nothing ui and nothing icons, readable without JavaScript, deployable from the shared Pages workflow under any base
path.

**Options.**

- **Docusaurus.** Complete, but its own theme system and Infima CSS would fight nothing ui, its React version lags,
  and swizzling the layout for every site is the opposite of one shared shell.
- **Next.js static export.** Already used for the first ui site plan. Heavy for documentation, the App Router's
  conventions leak into content, and `basePath` must be known at build configuration time in every repository.
- **Vite + React 19 prerendering (chosen).** Vite builds a client and a server bundle; each route is rendered with
  `react-dom/static` and hydrated. MDX, Shiki and MiniSearch plug in directly. The whole generator is one package with
  one CLI, and sites contain only content and a config.

**Consequences.** We own routing, the dev server and prerendering (a few hundred lines, tested). No user Vite plugins
in v1. React Server Components are not used: pages are client components prerendered once.

## ADR-002: Translations live in a folder per locale

**Status:** accepted, 2026-12-11.

**Context.** Sites are written in English, French and Spanish. A site turns locales on with `locales: ['en', 'fr', 'es']`
and `defaultLocale: 'en'` in `docs.config.ts`; a site without `locales` is English only, and a `fr/` folder there is
ordinary content, as before. A translated page needs a place next to, or away from, its original.

**Options.**

- **A suffix next to the original (`setup.fr.mdx`).** Three files per page side by side, and every relative link of a
  translation would lead to the original.
- **A folder per locale (chosen).** `<contentDir>/<page>.mdx` is the default locale, `<contentDir>/fr/<page>.mdx` its
  French translation, `<contentDir>/es/<page>.mdx` its Spanish one. The folder mirrors the URL (`/fr/setup/`), so
  finding the file of a page, or the pages still to translate, needs no convention beyond the one routes already
  follow. Relative links between pages of one language keep working as written (`./setup.mdx` in `fr/` is the French
  page). A translator works in one folder, and a review of a language is the diff of one folder.

**Consequences.** A translation's route is the original's under the locale's prefix: its path below `fr/` must match
the original's path, and a file in `fr/` with no original fails the build. Images and other files next to the original
are reached from a translation with `../` (or kept in a folder shared by both). Frontmatter (title, description, order,
sidebar label) is per file: a translation sets its own.

## ADR-003: Every page exists in every locale; untranslated ones point to the original

**Status:** accepted, 2026-12-11.

**Context.** Translations arrive page by page. A reader of `/fr/` should never hit a 404 where the English page exists,
and search engines should not index English text as French.

**Options.**

- **Only translated pages exist in a locale.** Every missing translation is a 404 or a link back to the English site,
  and a locale cannot be turned on before most of it is translated.
- **Every page in every locale, untranslated ones marked as copies (chosen).** Without a translation, the page shows the
  default locale's content under the locale's shell, with a notice ("not translated yet") written in the locale and
  `lang` set to the content's language on the article. Its links to other pages lead to their version in the reader's
  locale. Its `canonical` is the original page and its `og:locale` the original's language; it is left out of the
  sitemap, of the `hreflang` alternates and of the locale's `llms.txt`, and kept in the locale's search index (the
  reader searching in French still finds the page). The home of a locale counts as translated once
  `translations.<locale>` has an entry (title, tagline, nav, home lists). The changelog is shown untranslated; a
  generated page too, unless `pages()` returns a version of it with that `locale` (amended 2026-12-11).

**Consequences.** A site can turn a locale on before any page is translated, and each translation, once merged,
replaces its fallback, enters the sitemap and becomes an `hreflang` alternate. Each locale has its own 404
(`fr/404.html`), which hosts that serve a folder's `404.html` use; GitHub Pages serves the root one, in the default
locale.

## ADR-004: No redirect on the reader's language

**Status:** accepted, 2026-12-11.

**Context.** Sites are static (GitHub Pages). A reader may land on a language they do not read.

**Options.**

- **Redirect on `Accept-Language` or `navigator.language`.** It sends crawlers and readers away from the URL they asked
  for, and Google recommends against it.
- **No redirect, links to the other languages (chosen).** The header's language switcher is a list of links to the
  current page in each language (`lang` and `hreflang` on each link, the current one with `aria-current`). The choice
  is kept in `localStorage` (`nd-locale`) only to show, on the default locale's home, a hint linking the home in that
  language.

**Consequences.** `/` always serves the default locale; a reader who picked French sees the hint there, and nowhere
else.

## ADR-005: The shell's strings are a typed dictionary per locale

**Status:** accepted, 2026-12-11.

**Context.** Every string of the shell (navigation, search, previous and next, colour mode, skip link, 404, notices,
components, Open Graph image labels) must exist in every locale, with the language's own word order, plurals, dates and
numbers.

**Options.**

- **An i18n library with message files (ICU or JSON).** A runtime dependency and a format to learn, and a missing key
  is only found at run time.
- **A typed dictionary per locale (chosen).** `src/i18n/messages.ts` holds one `Messages` object per locale. The type
  makes a missing key a compile error, so `tsc` (and with it the package build) fails; a test checks the same at run
  time. Strings that take values are functions (`noResults(query)`), so word order and plurals stay the language's.
  Dates and numbers go through `Intl` with the locale's tag.

**Consequences.** Adding a language is adding a dictionary and a `LOCALE_INFO` entry: `Locale` is the union of the
dictionaries the shell ships, and a site cannot name a locale without one.

## ADR-006: Stale translations are found by commit dates

**Status:** accepted, 2026-12-11.

**Context.** A translation goes stale when its original changes after it. Writers need the list of untranslated and
stale pages, in CI too, without it ever blocking a change to the English.

**Options.**

- **A hash of the original recorded in the translation's frontmatter.** Exact, but every translator must stamp it,
  generated pages have no frontmatter, and a stamp copied by mistake hides a stale page.
- **The last commit dates of the original and of its translation (chosen).** Nothing to maintain: a translation is
  stale when its original's last commit is later than its own. A generated page compares the files of its `editPath`.

**Consequences.** `nothing-docs i18n` lists both kinds and exits 0 (1 with `--strict`); under GitHub Actions it writes
warning annotations and a step summary, and the shared CI workflow runs it with `continue-on-error`. It needs history:
the CI checks out the whole repository (`fetch-depth: 0`), and a shallow clone reports untranslated pages only. A typo
fixed in the English marks its translations stale until a translator checks them and updates the translation.

## ADR-007: Link preview images with Satori and resvg, at build time

**Status:** accepted, 2026-12-11.

**Context.** Every page needs its own Open Graph image (1200 × 630 PNG) so a link shared on GitHub, Slack, X or
LinkedIn shows the page, not a blank card. The image must look like the site (the field manual sheet, the project's
colour, Recursive), be drawn on any machine that builds a site, including the Pages workflow on Ubuntu without a
browser, and cost readers nothing.

**Options.**

- **A screenshot with Playwright.** Pixel-perfect, but every Pages build would install Chromium (about 150 MB) to
  draw a few dozen images, and the build would depend on a browser starting.
- **sharp (libvips and librsvg).** Fast, but text goes through the system's fonts (fontconfig): Recursive would have
  to be installed on each runner, and line wrapping would still be ours to write.
- **A hand-written SVG rasterised by resvg.** One dependency, but titles of any length need text measuring and
  wrapping, which is what a layout engine is for.
- **Satori and resvg (chosen).** Satori lays out a tree of flexbox elements with real font metrics (Yoga and
  opentype.js) and writes an SVG with the text as paths; `@resvg/resvg-js` turns it into a PNG with a prebuilt
  binary for each platform, no system library and no fonts to install.

**Consequences.**

- Two dependencies of the generator, used only by `nothing-docs build`: nothing reaches the browser bundle. Both
  are MPL-2.0 (file-level copyleft, used unmodified). The install grows by about 30 MB (Satori with HarfBuzz, and one
  resvg binary of 3 to 4 MB for the platform).
- The images use three static cuts of Recursive (`src/fonts`, OFL-1.1, about 38 KB each), cut from the variable font
  the site already ships, because Satori reads TTF, OTF and WOFF but neither WOFF2 nor variation axes.
- An image takes about 0.2 s (measured: 164 ms each over ten pages); `seo.images: false` turns them off.
- `hast-util-to-html` (unified, like the other `hast-util-*`) serialises the release notes of the changelog feed.
- Dev only: `lighthouse` and `chrome-launcher` run the Lighthouse gate in the browser tests, with the Chrome for
  Testing that Playwright already installs.

## ADR-008: The Lighthouse gate fails on what does not depend on the runner's CPU

**Status:** accepted, 2026-12-11.

**Context.** Every site is audited with Lighthouse (mobile) before it is published. Lighthouse simulates a slow phone
by multiplying the host's CPU time, so Performance, FCP, LCP and TBT follow the machine's load: a page scored 100
locally and 94 on a shared GitHub runner, and the median of three runs did not help, the three runs sharing the same
slow runner. A hard Performance 95 would fail pull requests and deploys at random.

**Options.**

- **Performance ≥ 95 as a hard gate.** The target, but flaky by design on shared runners.
- **Performance reported, never gating.** Stable, but a real regression would ship unnoticed.
- **A Performance floor well under the target, plus budgets on what the CPU does not change (chosen).** SEO 100,
  Accessibility 100 and Best Practices 95 stay hard (they are deterministic); Performance fails under 90 only, which
  a slow runner does not reach but a real regression does; CLS ≤ 0.1 and the bytes and JavaScript bytes a page
  transfers (each site's heaviest audited page when set, plus 10 %) catch the regressions that make pages slow. The
  95 target, LCP and TBT are reported in the job summary.

**Consequences.** The numbers live in `THRESHOLDS` in `scripts/lighthouse.ts` only: the Pages workflow of
getnothing/config runs the script and repeats none of them, and `--thresholds` prints them. A page that grows for a
good reason raises its site's byte budget in the same pull request, with the new measure. The failing audits shown are
those of the run whose Performance score is the median. The static server the gate uses gzips text as GitHub Pages
does, so the bytes are what a reader downloads.

## Dependencies

| Package                                                                                              | Why                                                                 |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `@getnothing/ui`, `@getnothing/icons`                                                                | The layout and MDX components; one look for every site              |
| `@fontsource-variable/recursive`                                                                     | The site theme's typeface (text, display and its MONO axis)         |
| `react`, `react-dom`                                                                                 | Rendering, prerendering (`react-dom/static`) and hydration          |
| `vite`, `@vitejs/plugin-react`                                                                       | Dev server, client and server bundles                               |
| `@mdx-js/rollup`, `@mdx-js/mdx`                                                                      | Markdown and MDX to React                                           |
| `remark-gfm`, `remark-frontmatter`, `remark-mdx-frontmatter`                                         | Tables, task lists, frontmatter                                     |
| `unified`, `vfile`, `unist-util-visit`, `mdast-util-*`, `hast-util-*`, `estree-util-value-to-estree` | Writing the remark and rehype plugins                               |
| `rehype-raw`                                                                                         | Raw HTML in `.md` pages, so a README and a page read the same       |
| `github-slugger`                                                                                     | Heading ids identical to GitHub's                                   |
| `shiki`, `@shikijs/rehype`                                                                           | Syntax highlighting at build time, light and dark                   |
| `minisearch`                                                                                         | The local search index, built at build time, loaded on first search |
| `yaml`                                                                                               | Frontmatter parsing                                                 |
| `satori`, `@resvg/resvg-js`                                                                          | The link preview image of every page, at build time (ADR-007)       |
| `hast-util-to-html`                                                                                  | The release notes in the changelog's Atom feed                      |
