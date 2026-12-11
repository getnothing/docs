# Decisions

Architecture decision log of `@getnothing/docs`. Newest at the bottom. Each entry: context, decision, consequences.

## ADR-001 — Translations live in a folder per locale

- **Context:** sites are written in English, French and Spanish ("Docs in English, French and Spanish"). A translated
  page could live next to its original with a suffix (`setup.fr.mdx`) or in a folder per locale
  (`<contentDir>/fr/setup.mdx`).
- **Decision:** a folder per locale. `<contentDir>/<page>.mdx` is the default locale (English unless `defaultLocale`
  says otherwise), `<contentDir>/fr/<page>.mdx` its French translation, `<contentDir>/es/<page>.mdx` its Spanish one.
  `locales: ['en', 'fr', 'es']` and `defaultLocale: 'en'` in `docs.config.ts` turn it on; a site without `locales` is
  English only, and a `fr/` folder there is ordinary content, as before.
- **Why:**
  - The folder mirrors the URL (`/fr/setup/`), so finding the file of a page, or the pages still to translate, needs
    no convention beyond the one routes already follow.
  - Relative links between pages of one language keep working as written (`./setup.mdx` in `fr/` is the French
    page), and the build sends a link to a page without a translation to that page in the reader's language.
  - A translator works in one folder, and a review of a language is the diff of one folder.
  - Suffixes would put three files per page side by side, and every relative link of a translation would lead to the
    original.
- **Consequences:**
  - A translation's route is the original's under the locale's prefix: its path below `fr/` must match the original's
    path. A file in `fr/` with no original fails the build.
  - Images and other files next to the original are reached from a translation with `../` (or kept in a folder
    shared by both).
  - Frontmatter (title, description, order, sidebar label) is per file: a translation sets its own.

## ADR-002 — Every page exists in every locale; untranslated ones point to the original

- **Context:** translations arrive page by page. A reader of `/fr/` should never hit a 404 where the English page
  exists, and search engines should not index English text as French.
- **Decision:** every page is prerendered in every locale. Without a translation, the page shows the default locale's
  content under the locale's shell, with a notice ("not translated yet") written in the locale and `lang` set to the
  content's language on the article. Its `canonical` is the original page; it is left out of the sitemap, of the
  `hreflang` alternates and of the locale's `llms.txt`, and kept in the locale's search index (the reader searching in
  French still finds the page). The home of a locale counts as translated once `translations.<locale>` has an entry
  (title, tagline, nav, home lists). The changelog and generated pages are shown untranslated.
- **Consequences:**
  - A site can turn a locale on before any page is translated, and each translation, once merged, replaces its
    fallback, enters the sitemap and becomes an `hreflang` alternate.
  - Each locale has its own 404 (`fr/404.html`), which hosts that serve a folder's `404.html` use; GitHub Pages
    serves the root one, in the default locale.

## ADR-003 — No redirect on the reader's language

- **Context:** sites are static (GitHub Pages); a redirect on `Accept-Language` or `navigator.language` sends crawlers
  and readers away from the URL they asked for, and Google recommends against it.
- **Decision:** no redirect. The header's language switcher is a list of links to the current page in each language
  (`lang` and `hreflang` on each link, the current one with `aria-current`). The choice is kept in `localStorage`
  (`nd-locale`) only to show, on the default locale's home, a hint linking the home in that language.
- **Consequences:** `/` always serves the default locale; a reader who picked French sees the hint there, and nowhere
  else.

## ADR-004 — The shell's strings are a typed dictionary per locale

- **Decision:** every string of the shell (navigation, search, previous and next, colour mode, skip link, 404,
  notices, components, Open Graph image labels) comes from `src/i18n/messages.ts`, one `Messages` object per locale.
  The type makes a missing key a compile error, so `tsc` (and with it the package build) fails; a test checks the same
  at run time. Strings that take values are functions (`noResults(query)`), so word order and plurals stay the
  language's. Dates and numbers go through `Intl` with the locale's tag.
- **Consequences:** adding a language is adding a dictionary and a `LOCALE_INFO` entry: `Locale` is the union of the
  dictionaries the shell ships, and a site cannot name a locale without one.
