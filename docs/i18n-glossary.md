# Translation glossary

How the getnothing sites are written in French and Spanish. Every translator, human or agent, follows it, so a reader
moving from nothing ui to nothing cli reads the same words. How translations are laid out (one folder per language)
is in [Writing pages](./site/writing-pages.mdx#translations).

## Register

- **French: `vous`.** Imperative in the `vous` form: « Installez le paquet », never « Installe ».
- **Spanish: `tú`.** Imperative in the `tú` form: «Instala el paquete», never «Instale».
- Same tone as the English: short sentences, present tense, plain words, the reader's task first. Translate the
  meaning, not the words: a sentence that reads as a translation is rewritten.
- Keep the English structure of a page: same headings, same order, same examples, same links. Do not add or remove
  content. A heading's id changes with its text; update the links to it in the same language.

## Never translated

- Code: code blocks, inline code, file names and paths, commands and their options (`--force`), environment
  variables, JSON and YAML keys, CSS custom properties (`--nt-primary`), `data-*` attributes.
- API names: components (`Button`, `Dialog`), parts (`DialogContent`), props (`asChild`), hooks, types, functions,
  MDX components (`<Steps>`, `<PropsTable>`), config fields (`defaultLocale`).
- Product and project names, always lowercase as in English: getnothing, nothing ui, nothing icons, nothing cli,
  nothing mcp, nothing config, nothing docs, nothing storybook. Third-party names: React, Storybook, GitHub, Vite,
  Tailwind, WAI-ARIA, WCAG, npm, pnpm.
- Comments inside code blocks stay in English, like the code. Strings a reader sees in an example (`Save changes`)
  stay as they are in the code too.
- Keyboard keys in `<Kbd>`: `Tab`, `Escape`, `Enter`, `Space`, arrows.

## Typography

|                      | French                                                     | Spanish                                  |
| -------------------- | ---------------------------------------------------------- | ---------------------------------------- |
| Quotes               | « texte », with a no-break space (U+00A0) inside           | «texto», no space                        |
| Before `: ; ! ?`     | a no-break space (U+00A0): « Note : »                      | no space; opening `¿` and `¡`            |
| Apostrophe           | typographic `’`                                            | —                                        |
| Ellipsis             | `…`                                                        | `…`                                      |
| Numbers              | `1 512` (no-break space), `0,9` in prose; code keeps `0.9` | `1512`, `0,9` in prose; code keeps `0.9` |
| Capitals in headings | first word and proper nouns only                           | first word and proper nouns only         |

The English page uses an em dash rarely; translations do the same and prefer a colon or a new sentence.

## Terms

| English                          | French                                    | Spanish                                  | Note                                                       |
| -------------------------------- | ----------------------------------------- | ---------------------------------------- | ---------------------------------------------------------- |
| accessibility                    | accessibilité                             | accesibilidad                            |                                                            |
| accessible name                  | nom accessible                            | nombre accesible                         |                                                            |
| agent (AI)                       | agent                                     | agente                                   |                                                            |
| announcer (live)                 | annonceur live partagé                    | anunciador live compartido               | `announce()`; « annoncé poliment (polite) »                |
| backdrop                         | voile                                     | fondo                                    | behind a modal Dialog                                      |
| breadcrumb                       | fil d’Ariane                              | ruta de navegación                       |                                                            |
| build (noun)                     | build (m.)                                | build (m.)                               | « le build », «el build»                                   |
| build (verb), generate           | générer                                   | generar                                  | « générer le site »                                        |
| bundle size                      | poids (dans le bundle)                    | peso (en el bundle)                      | the Size section of a component page                       |
| card                             | carte                                     | tarjeta                                  |                                                            |
| cascade layer                    | couche de cascade                         | capa de cascada                          |                                                            |
| catalog                          | catalogue                                 | catálogo                                 |                                                            |
| changelog                        | journal des modifications                 | registro de cambios                      | the shell's word                                           |
| changeset                        | changeset (m.)                            | changeset (m.)                           |                                                            |
| CLI, command line                | CLI (f.), ligne de commande               | CLI (f.), línea de comandos              | « la CLI »                                                 |
| colour mode, light, dark         | mode de couleur, clair, sombre            | modo de color, claro, oscuro             |                                                            |
| commit, pull request, branch     | commit (m.), pull request (f.), branche   | commit (m.), pull request (f.), rama     |                                                            |
| component                        | composant                                 | componente                               |                                                            |
| custom property (CSS)            | propriété personnalisée                   | propiedad personalizada                  |                                                            |
| default (value)                  | par défaut                                | por defecto                              |                                                            |
| deploy                           | déployer                                  | desplegar                                |                                                            |
| deprecated                       | obsolète                                  | obsoleto                                 | « obsolète depuis la version 1.2 »                         |
| design system                    | design system (m.)                        | sistema de diseño                        |                                                            |
| docs, documentation              | documentation, doc                        | documentación, docs                      |                                                            |
| eject                            | éjecter                                   | eyectar                                  | `nothing eject`                                            |
| entry point                      | point d’entrée                            | punto de entrada                         |                                                            |
| example                          | exemple                                   | ejemplo                                  |                                                            |
| faceplate                        | façade                                    | frontal                                  | a project's colour on its site                             |
| fallback (avatar)                | repli                                     | contenido de reserva                     |                                                            |
| field (form)                     | champ                                     | campo                                    | `Field` stays in code                                      |
| flag, option (CLI)               | option                                    | opción                                   |                                                            |
| focus (keyboard)                 | focus (m.)                                | foco                                     | « le focus revient », «el foco vuelve»                     |
| forced-colors mode               | mode couleurs forcées                     | modo de colores forzados                 |                                                            |
| foundation, semantic tokens      | tokens de fondation, sémantiques          | tokens base, semánticos                  | the token tiers                                            |
| frontmatter                      | frontmatter (m.)                          | frontmatter (m.)                         |                                                            |
| get started (button)             | bien démarrer                             | empezar                                  | a call to action                                           |
| getting started                  | bien démarrer                             | primeros pasos                           | page title                                                 |
| hash                             | hash (m.)                                 | hash (m.)                                |                                                            |
| heading                          | titre                                     | encabezado                               |                                                            |
| headless                         | sans style (headless)                     | sin estilos (headless)                   | « headless » in brackets on first use per page             |
| hit area                         | zone cliquable                            | área de clic                             |                                                            |
| home (page)                      | accueil                                   | inicio                                   |                                                            |
| hover                            | survol                                    | al pasar el cursor                       |                                                            |
| icon, weight (of an icon)        | icône, graisse                            | icono, peso                              |                                                            |
| input (of a workflow)            | entrée                                    | entrada                                  |                                                            |
| keyboard, shortcut               | clavier, raccourci                        | teclado, atajo                           |                                                            |
| label (visible text)             | libellé                                   | etiqueta                                 |                                                            |
| landmark (ARIA)                  | landmark                                  | landmark                                 | never « repère » or « región », which is the `region` role |
| licence                          | licence                                   | licencia                                 |                                                            |
| live region                      | région live                               | región live                              |                                                            |
| locale, language                 | langue                                    | idioma                                   | « locale » only for the config field                       |
| lockfile                         | fichier de verrouillage                   | lockfile (m.)                            |                                                            |
| MCP server, tool                 | serveur MCP, outil                        | servidor MCP, herramienta                |                                                            |
| meter                            | jauge                                     | medidor                                  |                                                            |
| open source                      | open source                               | de código abierto                        |                                                            |
| overlay                          | overlay (m.)                              | overlay (m.)                             | Dialog, Popover, Tooltip                                   |
| overview                         | vue d’ensemble                            | visión general                           | page title                                                 |
| package                          | paquet                                    | paquete                                  | npm package                                                |
| package manager                  | gestionnaire de paquets                   | gestor de paquetes                       |                                                            |
| padding                          | marge intérieure                          | relleno                                  |                                                            |
| part (of a component)            | partie                                    | parte                                    |                                                            |
| peer dependency                  | peer dependency (f.)                      | peer dependency (f.)                     |                                                            |
| placeholder (Skeleton)           | espace réservé                            | marcador de posición                     | the `placeholder` attribute stays as is                    |
| preset                           | preset (m.)                               | preset (m.)                              |                                                            |
| primitive                        | primitive (f.)                            | primitiva                                |                                                            |
| prop, props                      | prop (f.), props                          | prop (f.), props                         | « la prop `asChild` »                                      |
| provider                         | provider (m.)                             | provider (m.)                            | `IconProvider`                                             |
| readout                          | relevé                                    | lectura                                  | the home demo's readings                                   |
| reduced motion                   | mouvement réduit                          | movimiento reducido                      |                                                            |
| registry                         | registre                                  | registro                                 |                                                            |
| release (noun), version          | version, publication                      | versión, publicación                     | `GitHub Release` stays                                     |
| render                           | afficher, rendu côté serveur              | renderizar, renderizado en el servidor   |                                                            |
| repository                       | dépôt                                     | repositorio                              |                                                            |
| reusable workflow                | workflow réutilisable (m.)                | workflow reutilizable (m.)               |                                                            |
| runtime dependency               | dépendance à l’exécution                  | dependencia en tiempo de ejecución       |                                                            |
| screen reader                    | lecteur d’écran                           | lector de pantalla                       |                                                            |
| search                           | recherche                                 | búsqueda                                 |                                                            |
| server-safe                      | compatible serveur                        | apto para servidor                       | no hook, no `"use client"`                                 |
| settings                         | réglages                                  | ajustes                                  |                                                            |
| sidebar                          | barre latérale                            | barra lateral                            |                                                            |
| source you own                   | code source qui vous appartient           | código fuente que es tuyo                | the CLI's promise                                          |
| spec sheet                       | caractéristiques                          | especificaciones                         | the home's specs                                           |
| story (Storybook)                | story (f.)                                | story (f.)                               | « une story », «una story»                                 |
| stroke width                     | épaisseur de trait                        | grosor de trazo                          |                                                            |
| stylesheet                       | feuille de style                          | hoja de estilos                          |                                                            |
| tab order                        | ordre de tabulation                       | orden de tabulación                      |                                                            |
| tab, panel                       | onglet, panneau                           | pestaña, panel                           | `Tabs` stays in code                                       |
| tagline                          | accroche                                  | eslogan                                  |                                                            |
| tarball                          | archive                                   | tarball (m.)                             |                                                            |
| textarea (in a sentence)         | zone de texte                             | área de texto                            | `Textarea` as a component name                             |
| theme, theming                   | thème, thèmes                             | tema, temas                              |                                                            |
| tier (of tokens)                 | niveau                                    | nivel                                    |                                                            |
| token (design)                   | token (m.)                                | token (m.)                               |                                                            |
| tooltip                          | infobulle                                 | tooltip (m.)                             | `Tooltip` stays in code                                    |
| track, indicator                 | piste, indicateur                         | pista, indicador                         | of Progress, Meter, Switch                                 |
| translation, untranslated, stale | traduction, non traduite, périmée         | traducción, sin traducir, desactualizada |                                                            |
| tree-shakable                    | compatible avec le tree-shaking           | compatible con tree-shaking              |                                                            |
| trigger                          | déclencheur                               | activador                                |                                                            |
| truncate, line clamp             | tronquer, limite de lignes                | truncar, límite de líneas                |                                                            |
| type scale                       | échelle typographique                     | escala tipográfica                       |                                                            |
| update (verb)                    | mettre à jour                             | actualizar                               |                                                            |
| upstream                         | amont                                     | upstream                                 | « en amont »                                               |
| usage                            | utilisation                               | uso                                      | heading                                                    |
| variant, tone                    | variante, ton                             | variante, tono                           | prop values stay in code                                   |
| visually hidden                  | masqué visuellement                       | oculto visualmente                       |                                                            |
| when to use, when not to use     | quand l’utiliser, quand ne pas l’utiliser | cuándo usarlo, cuándo no usarlo          |                                                            |

## Page titles

| English         | French           | Spanish               |
| --------------- | ---------------- | --------------------- |
| Getting started | Bien démarrer    | Primeros pasos        |
| Overview        | Vue d’ensemble   | Visión general        |
| Installation    | Installation     | Instalación           |
| Configuration   | Configuration    | Configuración         |
| Theming         | Thèmes           | Temas                 |
| Tokens          | Tokens           | Tokens                |
| Primitives      | Primitives       | Primitivas            |
| Usage           | Utilisation      | Uso                   |
| Writing pages   | Écrire des pages | Escribir páginas      |
| Generated pages | Pages générées   | Páginas generadas     |
| Deploying       | Déployer         | Desplegar             |
| Setup           | Mise en place    | Configuración inicial |
| Tools           | Outils           | Herramientas          |

## Search results and link previews

- A page's `title` and `description` are translated like the rest; the description keeps 70 to 160 characters in
  every language, and differs from the other pages' of the same language.
- A site's `title` stays the product name. Its translated `tagline` is the home's description: 70 to 160
  characters.

## Keeping translations in step

A translation is stale when its English page changed after it: `nothing-docs i18n` lists the untranslated and stale
pages of a site, and CI shows the list as a warning. Update the translation in the same pull request as the English
when you can; otherwise the warning stays until someone does.
