---
'@getnothing/docs': minor
---

Generated pages can be translated: `pages()` receives `locales` and `defaultLocale`, and a page returned with `locale: 'fr'` is the French version of the page on the same `route`, served at `/fr/<route>/` as a translation (its own props, title, description, sidebar group and table of contents). `nothing-docs i18n` lists, for each language, the pages not translated yet and the translations older than their original (by the last commit of each file, the `editPath` for a generated page); it exits with 0, or 1 under `--strict`, and writes warning annotations and a step summary under GitHub Actions. The project switcher and the org landing describe each project in the reader's language and link to its site in that language (`projectHref`). This site, its home and its demo now read in English, French and Spanish.
