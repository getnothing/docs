// Pure: the shell's strings in every language it ships. Typed: a missing key in any dictionary fails `tsc`, and with
// it the package build; `missingKeys` checks the same at run time (tests, and sites built from JavaScript).
import type { Locale } from './locales.ts';

type Mode = 'system' | 'light' | 'dark';
type ProjectGroup = 'Libraries' | 'Tools' | 'Apps';

export interface Messages {
  /** Each language's name, written in this language: `{ en: 'anglais', … }` in French. */
  languageNames: Record<Locale, string>;
  skipToContent: string;
  header: {
    menu: string;
    navigation: string;
    close: string;
    mainNav: string;
    repository: string;
    /** The language switcher's label. */
    language: string;
  };
  search: {
    button: string;
    placeholder: string;
    results: string;
    unavailable: string;
    loading: string;
    noResults: (query: string) => string;
    /** `count` is already formatted for the locale; `n` picks the plural. */
    resultCount: (n: number, count: string) => string;
  };
  theme: {
    modes: Record<Mode, string>;
    current: (mode: string) => string;
    switchTo: (mode: string) => string;
  };
  sidebar: { label: string; showPages: (group: string) => string };
  toc: { title: string };
  breadcrumb: string;
  pagination: {
    label: string;
    previous: string;
    next: string;
    previousPage: (title: string) => string;
    nextPage: (title: string) => string;
  };
  page: { edit: string; updated: string };
  notFound: { title: string; text: string; back: string };
  notices: {
    /** On a page shown in the default language because this one has no translation; `language` names it. */
    notTranslated: (language: string) => string;
    /** On the default home, for a reader who picked this language before. */
    landingHint: string;
    landingLink: string;
    dismiss: string;
  };
  footer: { licence: string; builtWith: string };
  home: {
    liveDemo: (name: string) => string;
    live: string;
    revision: string;
    revisionShort: string;
    parts: string;
    specifications: string;
    contents: string;
    titleBlock: string;
    project: string;
    licence: string;
    source: string;
    repository: string;
  };
  projects: {
    label: string;
    switchProject: (name: string) => string;
    groups: Record<ProjectGroup, string>;
    status: Record<'development' | 'planned', string>;
  };
  changelog: string;
  components: {
    note: string;
    tip: string;
    important: string;
    warning: string;
    caution: string;
    copyCode: string;
    copied: string;
    codeExamples: string;
    props: string;
    table: string;
    columns: { prop: string; type: string; default: string; description: string };
  };
  /** Labels of the generated Open Graph images, their alt text and the changelog feed's title. */
  og: {
    documentation: string;
    changelog: string;
    /** The home's sheet. */
    manual: string;
    /** The title block cell holding the page's address. */
    sheet: string;
    /** Alt text of a page's image: `page` is its title, `project` the site's. */
    pageAlt: (page: string, project: string) => string;
    feed: (project: string) => string;
  };
}

const en: Messages = {
  languageNames: { en: 'English', fr: 'French', es: 'Spanish' },
  skipToContent: 'Skip to content',
  header: {
    menu: 'Menu',
    navigation: 'Navigation',
    close: 'Close',
    mainNav: 'Main',
    repository: 'GitHub repository',
    language: 'Language',
  },
  search: {
    button: 'Search',
    placeholder: 'Search the docs',
    results: 'Results',
    unavailable: 'Search is unavailable offline',
    loading: 'Loading the search index…',
    noResults: (query) => `No results for "${query}"`,
    resultCount: (n, count) => `${count} ${n === 1 ? 'result' : 'results'}`,
  },
  theme: {
    modes: { system: 'system', light: 'light', dark: 'dark' },
    current: (mode) => `Colour mode: ${mode}`,
    switchTo: (mode) => `Switch to ${mode}`,
  },
  sidebar: { label: 'Docs', showPages: (group) => `Show ${group} pages` },
  toc: { title: 'On this page' },
  breadcrumb: 'Breadcrumb',
  pagination: {
    label: 'Previous and next pages',
    previous: 'Previous',
    next: 'Next',
    previousPage: (title) => `Previous: ${title}`,
    nextPage: (title) => `Next: ${title}`,
  },
  page: { edit: 'Edit on GitHub', updated: 'Updated' },
  notFound: {
    title: 'Page not found',
    text: 'This page does not exist or has moved. The search may find what you were looking for.',
    back: 'Back to the home page',
  },
  notices: {
    notTranslated: (language) => `This page is not translated yet: it is shown in ${language}.`,
    landingHint: 'These docs are also in English.',
    landingLink: 'Read them in English',
    dismiss: 'Dismiss',
  },
  footer: { licence: 'MIT licence', builtWith: 'Built with' },
  home: {
    liveDemo: (name) => `Live demo: ${name}`,
    live: 'Live',
    revision: 'Revision',
    revisionShort: 'Rev',
    parts: 'Parts',
    specifications: 'Specifications',
    contents: 'Contents',
    titleBlock: 'Title block',
    project: 'Project',
    licence: 'Licence',
    source: 'Source',
    repository: 'Repository',
  },
  projects: {
    label: 'Projects',
    switchProject: (name) => `Switch project, current: ${name}`,
    groups: { Libraries: 'Libraries', Tools: 'Tools', Apps: 'Apps' },
    status: { development: 'development', planned: 'planned' },
  },
  changelog: 'Changelog',
  components: {
    note: 'Note',
    tip: 'Tip',
    important: 'Important',
    warning: 'Warning',
    caution: 'Caution',
    copyCode: 'Copy code',
    copied: 'Copied',
    codeExamples: 'Code examples',
    props: 'Props',
    table: 'Table',
    columns: { prop: 'Prop', type: 'Type', default: 'Default', description: 'Description' },
  },
  og: {
    documentation: 'Documentation',
    changelog: 'Changelog',
    manual: 'Manual',
    sheet: 'Sheet',
    pageAlt: (page, project) => `${page}, in the ${project} documentation`,
    feed: (project) => `${project} changelog`,
  },
};

// French typography: a no-break space (U+00A0) before a colon and inside « guillemets ».
const fr: Messages = {
  languageNames: { en: 'anglais', fr: 'français', es: 'espagnol' },
  skipToContent: 'Aller au contenu',
  header: {
    menu: 'Menu',
    navigation: 'Navigation',
    close: 'Fermer',
    mainNav: 'Principal',
    repository: 'Dépôt GitHub',
    language: 'Langue',
  },
  search: {
    button: 'Rechercher',
    placeholder: 'Rechercher dans la doc',
    results: 'Résultats',
    unavailable: 'La recherche n’est pas disponible hors ligne',
    loading: 'Chargement de l’index de recherche…',
    noResults: (query) => `Aucun résultat pour « ${query} »`,
    resultCount: (n, count) => `${count} ${n < 2 ? 'résultat' : 'résultats'}`,
  },
  theme: {
    modes: { system: 'système', light: 'clair', dark: 'sombre' },
    current: (mode) => `Mode de couleur : ${mode}`,
    switchTo: (mode) => `Passer en mode ${mode}`,
  },
  sidebar: { label: 'Documentation', showPages: (group) => `Afficher les pages de ${group}` },
  toc: { title: 'Sur cette page' },
  breadcrumb: 'Fil d’Ariane',
  pagination: {
    label: 'Pages précédente et suivante',
    previous: 'Précédent',
    next: 'Suivant',
    previousPage: (title) => `Précédent : ${title}`,
    nextPage: (title) => `Suivant : ${title}`,
  },
  page: { edit: 'Modifier sur GitHub', updated: 'Mis à jour le' },
  notFound: {
    title: 'Page introuvable',
    text: 'Cette page n’existe pas ou a été déplacée. La recherche peut retrouver ce que vous cherchiez.',
    back: 'Retour à l’accueil',
  },
  notices: {
    notTranslated: (language) => `Cette page n’est pas encore traduite : elle est affichée en ${language}.`,
    landingHint: 'Cette documentation existe aussi en français.',
    landingLink: 'La lire en français',
    dismiss: 'Ignorer',
  },
  footer: { licence: 'Licence MIT', builtWith: 'Construit avec' },
  home: {
    liveDemo: (name) => `Démo en direct : ${name}`,
    live: 'Direct',
    revision: 'Révision',
    revisionShort: 'Rév.',
    parts: 'Pièces',
    specifications: 'Caractéristiques',
    contents: 'Sommaire',
    titleBlock: 'Cartouche',
    project: 'Projet',
    licence: 'Licence',
    source: 'Source',
    repository: 'Dépôt',
  },
  projects: {
    label: 'Projets',
    switchProject: (name) => `Changer de projet, actuel : ${name}`,
    groups: { Libraries: 'Bibliothèques', Tools: 'Outils', Apps: 'Applications' },
    status: { development: 'en développement', planned: 'prévu' },
  },
  changelog: 'Journal des modifications',
  components: {
    note: 'Note',
    tip: 'Astuce',
    important: 'Important',
    warning: 'Attention',
    caution: 'Prudence',
    copyCode: 'Copier le code',
    copied: 'Copié',
    codeExamples: 'Exemples de code',
    props: 'Props',
    table: 'Tableau',
    columns: { prop: 'Prop', type: 'Type', default: 'Par défaut', description: 'Description' },
  },
  og: {
    documentation: 'Documentation',
    changelog: 'Journal des modifications',
    manual: 'Manuel',
    sheet: 'Planche',
    pageAlt: (page, project) => `${page}, dans la documentation de ${project}`,
    feed: (project) => `Journal des modifications de ${project}`,
  },
};

const es: Messages = {
  languageNames: { en: 'inglés', fr: 'francés', es: 'español' },
  skipToContent: 'Saltar al contenido',
  header: {
    menu: 'Menú',
    navigation: 'Navegación',
    close: 'Cerrar',
    mainNav: 'Principal',
    repository: 'Repositorio de GitHub',
    language: 'Idioma',
  },
  search: {
    button: 'Buscar',
    placeholder: 'Buscar en la documentación',
    results: 'Resultados',
    unavailable: 'La búsqueda no está disponible sin conexión',
    loading: 'Cargando el índice de búsqueda…',
    noResults: (query) => `No hay resultados para «${query}»`,
    resultCount: (n, count) => `${count} ${n === 1 ? 'resultado' : 'resultados'}`,
  },
  theme: {
    modes: { system: 'sistema', light: 'claro', dark: 'oscuro' },
    current: (mode) => `Modo de color: ${mode}`,
    switchTo: (mode) => `Cambiar a modo ${mode}`,
  },
  sidebar: { label: 'Documentación', showPages: (group) => `Mostrar las páginas de ${group}` },
  toc: { title: 'En esta página' },
  breadcrumb: 'Ruta de navegación',
  pagination: {
    label: 'Páginas anterior y siguiente',
    previous: 'Anterior',
    next: 'Siguiente',
    previousPage: (title) => `Anterior: ${title}`,
    nextPage: (title) => `Siguiente: ${title}`,
  },
  page: { edit: 'Editar en GitHub', updated: 'Actualizado el' },
  notFound: {
    title: 'Página no encontrada',
    text: 'Esta página no existe o se ha movido. La búsqueda puede encontrar lo que buscabas.',
    back: 'Volver a la página de inicio',
  },
  notices: {
    notTranslated: (language) => `Esta página aún no está traducida: se muestra en ${language}.`,
    landingHint: 'Esta documentación también está en español.',
    landingLink: 'Leerla en español',
    dismiss: 'Descartar',
  },
  footer: { licence: 'Licencia MIT', builtWith: 'Hecho con' },
  home: {
    liveDemo: (name) => `Demo en vivo: ${name}`,
    live: 'En vivo',
    revision: 'Revisión',
    revisionShort: 'Rev.',
    parts: 'Piezas',
    specifications: 'Especificaciones',
    contents: 'Contenido',
    titleBlock: 'Cajetín',
    project: 'Proyecto',
    licence: 'Licencia',
    source: 'Código fuente',
    repository: 'Repositorio',
  },
  projects: {
    label: 'Proyectos',
    switchProject: (name) => `Cambiar de proyecto, actual: ${name}`,
    groups: { Libraries: 'Bibliotecas', Tools: 'Herramientas', Apps: 'Aplicaciones' },
    status: { development: 'en desarrollo', planned: 'previsto' },
  },
  changelog: 'Registro de cambios',
  components: {
    note: 'Nota',
    tip: 'Consejo',
    important: 'Importante',
    warning: 'Advertencia',
    caution: 'Precaución',
    copyCode: 'Copiar el código',
    copied: 'Copiado',
    codeExamples: 'Ejemplos de código',
    props: 'Props',
    table: 'Tabla',
    columns: { prop: 'Prop', type: 'Tipo', default: 'Por defecto', description: 'Descripción' },
  },
  og: {
    documentation: 'Documentación',
    changelog: 'Registro de cambios',
    manual: 'Manual',
    sheet: 'Lámina',
    pageAlt: (page, project) => `${page}, en la documentación de ${project}`,
    feed: (project) => `Registro de cambios de ${project}`,
  },
};

/** Every dictionary, by locale. */
export const MESSAGES: Readonly<Record<Locale, Messages>> = { en, fr, es };

/**
 * The keys (dotted paths) of `reference` that `candidate` lacks, or has with another type or empty. The dictionaries
 * are typed, so this only finds what slipped past the compiler (a cast, a site built from JavaScript).
 */
export function missingKeys(reference: object, candidate: unknown, path = ''): string[] {
  const missing: string[] = [];
  const own = (object: unknown, key: string): unknown =>
    typeof object === 'object' && object !== null ? Object.getOwnPropertyDescriptor(object, key)?.value : undefined;
  for (const key of Object.keys(reference)) {
    const name = path ? `${path}.${key}` : key;
    const value = own(reference, key);
    const other = own(candidate, key);
    if (typeof value === 'object' && value !== null) missing.push(...missingKeys(value, other, name));
    else if (typeof other !== typeof value || other === '') missing.push(name);
  }
  return missing;
}
