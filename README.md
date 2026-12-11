<div align="center">
  <img src=".github/logo.svg" width="96" alt="nothing docs" />
  <h1>nothing docs</h1>
  <p><strong>Documentation sites for every getnothing project, built from Markdown and prerendered.</strong></p>
  <p>Markdown and MDX in, a static, searchable, accessible site out, styled with nothing ui and ready for GitHub Pages.</p>
  <p><a href="https://docs.getnothing.dev/">Website</a> · <a href="https://docs.getnothing.dev/getting-started/">Docs</a> · <a href="CHANGELOG.md">Changelog</a></p>

[![Release](https://img.shields.io/github/v/release/getnothing/docs?color=0e5a85)](https://github.com/getnothing/docs/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-44474a)](LICENSE)
[![CI](https://github.com/getnothing/docs/actions/workflows/ci.yml/badge.svg)](https://github.com/getnothing/docs/actions/workflows/ci.yml)
[![Built by AI](https://img.shields.io/badge/built%20by-AI%20agents-8ccfe8)](#-built-by-ai)

</div>

<p align="center"><img src=".github/assets/hero.webp" width="860" alt="The nothing docs home page: the title, the install command, two buttons and a grid of features, on the primer grey of the site theme" /></p>

> [!NOTE]
> Version 0.1 builds every getnothing site: Markdown and MDX pages, generated pages, search, the changelog, sitemap
> and `llms.txt`. User Vite plugins, versioned docs and translations are not supported yet. Releases are on
> [GitHub](https://github.com/getnothing/docs/releases).

## 📖 Table of Contents

- [✨ What it is](#-what-it-is)
- [🖼️ A look inside](#%EF%B8%8F-a-look-inside)
- [⚙️ How it works](#%EF%B8%8F-how-it-works)
- [💾 Install](#-install)
- [🚀 Usage](#-usage)
- [🛠️ Build from source](#%EF%B8%8F-build-from-source)
- [📂 Project layout](#-project-layout)
- [🤖 Built by AI](#-built-by-ai)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [⭐ Star History](#-star-history)

## ✨ What it is

nothing docs is the documentation generator of the getnothing projects. Point it at a folder of Markdown and MDX
files and a `docs.config.ts`, and it builds a static site: every page prerendered to HTML, a sidebar from your
folders, a table of contents, local search, a colour-mode switch, a project switcher, a sitemap and `llms.txt`.
Every page is ready to be found and shared: a short title and description, canonical URL, structured data, and a
link preview image drawn at build time in the project's colour.

It is a small, opinionated Docusaurus for one family of sites. The layout is built with
[nothing ui](https://github.com/getnothing/ui) and [nothing icons](https://github.com/getnothing/icons), so every
getnothing site looks and behaves the same, and every ui component works in MDX without an import.

| Feature         | What you get                                                                 |
| --------------- | ---------------------------------------------------------------------------- |
| Pages           | `.md` and `.mdx`, frontmatter, GitHub alerts, links between files, images    |
| Generated pages | Pages from code, e.g. one per component from its metadata and stories        |
| Search          | A local index of every section, opened with `⌘K`, `Ctrl K` or `/`            |
| Languages       | English, French and Spanish: a folder per language, `hreflang`, a switcher   |
| Checks          | Broken links, route collisions and invalid frontmatter fail the build        |
| Accessibility   | Landmarks, a skip link, keyboard paths and axe-clean pages in light and dark |
| Deploy          | The getnothing Pages workflow in docs mode, under any base path              |

## 🖼️ A look inside

<table>
  <tr>
    <td width="50%"><img src=".github/assets/look-1.webp" alt="A docs page with the sidebar, the five callout types and the table of contents" /><br /><sub><b>Docs page</b>: sidebar, callouts and a table of contents that follows the reader.</sub></td>
    <td width="50%"><img src=".github/assets/look-2.webp" alt="The getting started page in dark mode, with numbered steps and package manager tabs" /><br /><sub><b>Dark mode</b>: steps, package manager tabs and highlighted code.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src=".github/assets/look-3.webp" alt="The search dialog open on the word frontmatter, results grouped by page with matches highlighted" /><br /><sub><b>Search</b>: grouped by page, matches marked, all in the browser.</sub></td>
    <td width="50%"><img src=".github/assets/hero.webp" alt="The home page of the nothing docs site" /><br /><sub><b>Home</b>: hero, install command and features, all from the config.</sub></td>
  </tr>
</table>

## ⚙️ How it works

A build has four steps:

1. **Resolve.** `docs.config.ts` is read and validated; the content folder becomes a list of routes, the sidebar and
   the date of each page's last commit.
2. **Bundle.** Vite builds the site twice, for the browser and for Node. Markdown goes through MDX with GitHub-style
   slugs, alerts, link rewriting and Shiki highlighting at build time.
3. **Prerender.** Every route is rendered to HTML with React 19, waiting for every lazy part, so pages are complete
   without JavaScript. The browser bundle then hydrates them.
4. **Write.** The HTML with each page's head (title, description, canonical, Open Graph, JSON-LD),
   `search-index.json` (MiniSearch, built from the rendered pages), a preview image per page, the favicons,
   `sitemap.xml`, `robots.txt`, the changelog's Atom feed, `llms.txt`, `404.html` and the static files are written,
   after every internal link has been checked.

The dev server renders each page on request with the same pipeline and reloads the browser when a page or the config
changes. Design decisions and the dependency list are in [.github/DECISIONS.md](.github/DECISIONS.md).

## 💾 Install

```sh
pnpm add -D @getnothing/docs
```

## 🚀 Usage

```ts
// docs.config.ts
import { defineConfig } from '@getnothing/docs';

export default defineConfig({
  project: 'ui',
  title: 'nothing ui',
  tagline: 'Accessible React components.',
  repo: 'getnothing/ui',
});
```

```sh
pnpm exec nothing-docs dev       # http://localhost:5173
pnpm exec nothing-docs build     # dist/site
pnpm exec nothing-docs preview   # serve dist/site as GitHub Pages would
pnpm exec nothing-docs i18n      # pages not translated yet, and stale translations
```

Everything else, from frontmatter to the Pages workflow, is on [the website](https://docs.getnothing.dev/).

## 🛠️ Build from source

This repository is a submodule of [getnothing/monorepo](https://github.com/getnothing/monorepo); work from the monorepo
root (Node 26, pnpm 12).

```sh
git clone --recurse-submodules https://github.com/getnothing/monorepo.git
cd monorepo
pnpm install
pnpm --filter @getnothing/docs build
pnpm --filter @getnothing/docs test
pnpm --filter @getnothing/docs test:browser
```

## 📂 Project layout

```text
src/
├── config/        docs.config.ts types, loading and validation
├── content/       routes, frontmatter, sidebar and git dates
├── markdown/      remark and rehype plugins: alerts, links, headings, images, title
├── search/        search documents, index and browser client
├── i18n/          locales, the shell's dictionaries, language links of the head
├── components/    MDX components: Callout, CodeBlock, PackageManagerTabs, Steps, StoryPreview…
├── app/           the site shell (header, sidebar, search, home) and the client and server entries
├── node/          Vite config, virtual modules, dev server, build, preview
├── styles/        docs.css, on nothing ui tokens
└── cli.ts         nothing-docs dev | build | preview | i18n
docs/
└── site/          this package's own site
test/              the fixture site, build and browser tests
```

## 🤖 Built by AI

nothing docs is written by AI coding agents ([Claude Code](https://claude.com/claude-code)) directed and reviewed by
the getnothing maintainer. Every change goes through a pull request, tests and CI.

## 🤝 Contributing

Issues and pull requests are welcome. Commits follow [gitmoji](https://gitmoji.dev) (`✨ add the thing`), one logical
change per pull request, tests included; a change to the package carries a changeset.

## 📄 License

[MIT](LICENSE)

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=getnothing/docs&type=Date)](https://star-history.com/#getnothing/docs&Date)
