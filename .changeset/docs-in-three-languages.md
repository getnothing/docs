---
'@getnothing/docs': minor
---

Sites in English, French and Spanish. `locales: ['en', 'fr', 'es']` (and `defaultLocale`, `'en'` by default) prerenders every page in every language: `<contentDir>/fr/<page>.mdx` is the French translation, served at `/fr/<page>/`, and a page without one shows the English content with a "not translated yet" notice, links that stay in the reader's language and a `canonical` to the English page. Every page gets `<html lang>`, a canonical URL, `hreflang` alternates with `x-default`, `og:locale` and `og:locale:alternate`; the sitemap lists each translation with its `xhtml:link` alternates, and each language has its own search index and `llms.txt`. The header gains a language switcher (links to the current page in each language, no redirect). The shell's strings come from a typed dictionary per language, and dates and numbers are formatted with `Intl`. `translations` gives the config's own text (title, tagline, nav, home) in each language.
