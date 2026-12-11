import { parse } from 'yaml';

/** Overrides of a page's `<title>` and meta description, for search results and link previews. */
export interface SeoOverrides {
  title?: string;
  description?: string;
}

export interface Frontmatter {
  title?: string;
  description?: string;
  order?: number;
  sidebar_label?: string;
  hidden?: boolean;
  seo?: SeoOverrides;
}

type Scalar = 'string' | 'number' | 'boolean';

const FIELDS: Record<Exclude<keyof Frontmatter, 'seo'>, Scalar> = {
  title: 'string',
  description: 'string',
  order: 'number',
  sidebar_label: 'string',
  hidden: 'boolean',
};

const KEYS = ['title', 'description', 'order', 'sidebar_label', 'hidden'] as const satisfies ReadonlyArray<
  keyof typeof FIELDS
>;

const SEO_KEYS = ['title', 'description'] as const satisfies ReadonlyArray<keyof SeoOverrides>;

const BLOCK = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

function readSeo(value: unknown): SeoOverrides {
  if (!isRecord(value)) throw new TypeError(`frontmatter "seo" must be a map, got ${JSON.stringify(value)}`);
  const seo: SeoOverrides = {};
  for (const key of SEO_KEYS) {
    const field = value[key];
    if (field === undefined) continue;
    if (typeof field !== 'string') {
      throw new TypeError(`frontmatter "seo.${key}" must be a string, got ${JSON.stringify(field)}`);
    }
    seo[key] = field;
  }
  return seo;
}

/** Splits a page into its YAML frontmatter (known fields only, type-checked) and its body. */
export function readFrontmatter(source: string): { data: Frontmatter; body: string } {
  const match = BLOCK.exec(source);
  if (!match) return { data: {}, body: source };
  const raw: unknown = parse(match[1] ?? '');
  const data: Frontmatter = {};
  if (isRecord(raw)) {
    for (const key of KEYS) {
      const value = raw[key];
      if (value === undefined) continue;
      if (typeof value !== FIELDS[key]) {
        throw new TypeError(`frontmatter "${key}" must be a ${FIELDS[key]}, got ${JSON.stringify(value)}`);
      }
      Object.assign(data, { [key]: value });
    }
    if (raw.seo !== undefined) data.seo = readSeo(raw.seo);
  }
  return { data, body: source.slice(match[0].length) };
}
