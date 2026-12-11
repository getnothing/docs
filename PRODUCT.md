# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Developers evaluating a getnothing library (nothing ui, nothing icons, the nothing CLI, the MCP server, the shared
  config): they land on a project's home from GitHub, npm or a link, and decide in a minute whether it is worth trying.
- The same developers, later, reading the docs while they build: installing, looking up props, keyboard maps, tokens,
  commands, workflow inputs.
- Coding agents reading the same sites through `llms.txt`, `search-index.json` and the registry.
- The maintainers of each getnothing repository, who write a `docs.config.ts` and Markdown and get a site.

## Product Purpose

@getnothing/docs turns a repository's Markdown, MDX and generated pages into a prerendered GitHub Pages site built with
nothing ui and nothing icons. It must give every getnothing project two things: a home page that sells the library by
showing it working, and documentation pages that are pleasant and fast to read. Success: a visitor understands what
the library does from the first screen, and a reader finds and reads an answer without friction.

## Positioning

The sites are built with the libraries they document: the components, icons and themes on the page are the product
itself, so each home can run a live demo of its library instead of a picture of it.

## Operating Context

- Built inside the getnothing monorepo by the reusable `package-pages.yml` workflow, served from
  `<project>.getnothing.dev` (the org landing at `getnothing.dev`), rebuilt on push (the org landing daily).
- Projects today: ui (components, themes, registry, Storybook), icons (1,512 icons in six styles, catalog), cli
  (`nothing init/add/diff/theme`), mcp (11 read-only tools for agents), config (TypeScript/oxlint/oxfmt presets and
  reusable workflows), docs itself, storybook (front door) and website (org landing).

## Capabilities and Constraints

- Prerendered React 19 with Vite; works without JavaScript for reading; search, theme switch and demos hydrate.
- Uses @getnothing/ui and @getnothing/icons; no other UI library.
- Per-project customisation lives in `docs.config.ts` (confirmed scope: one shared getnothing identity, while each
  project chooses its accent, its nothing ui theme, its hero demo, its home sections, and may add its own CSS).
- Each project's home hero shows a live demo of that library, supplied by the project (confirmed).
- Accessibility floor: WCAG 2.1 AA, axe-clean pages in light and dark, keyboard and forced-colors support.

## Brand Commitments

- Names in lowercase: nothing ui, nothing icons, nothing docs, getnothing.
- Built by AI agents, said openly in every README.
- The maintainer finds the current sites too sober and flat; the docs pages must stay easy to read.
- References the maintainer gave for the level of craft: tanstack.com/query (live product demo in the hero), the
  AVA Code site, tuyo.com.

## Evidence on Hand

- Real numbers: 1,512 icons × 6 styles; 12 ui components; 11 MCP tools; 4 themes (neutral, neo-brutalist, editorial,
  site); versions from each package.json.
- No downloads, stars, users, testimonials or sponsors: none may be invented.

## Product Principles

1. Show the library working before describing it.
2. Reading comes first on doc pages: the identity frames the text, never competes with it.
3. One identity across getnothing, each project recognisable inside it.
4. Everything a visitor sees is built from nothing ui and nothing icons.

## Accessibility & Inclusion

WCAG 2.1 AA; every page passes axe in light and dark; keyboard, reduced motion and forced colors respected; content
readable without JavaScript.
