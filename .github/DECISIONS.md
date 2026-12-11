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
