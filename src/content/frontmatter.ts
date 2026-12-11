import { parse } from 'yaml';

export interface Frontmatter {
  title?: string;
  description?: string;
  order?: number;
  sidebar_label?: string;
  hidden?: boolean;
}

const FIELDS: Record<keyof Frontmatter, 'string' | 'number' | 'boolean'> = {
  title: 'string',
  description: 'string',
  order: 'number',
  sidebar_label: 'string',
  hidden: 'boolean',
};

const KEYS = ['title', 'description', 'order', 'sidebar_label', 'hidden'] as const satisfies ReadonlyArray<
  keyof Frontmatter
>;

const BLOCK = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

/** Splits a page into its YAML frontmatter (known fields only, type-checked) and its body. */
export function readFrontmatter(source: string): { data: Frontmatter; body: string } {
  const match = BLOCK.exec(source);
  if (!match) return { data: {}, body: source };
  const raw: unknown = parse(match[1] ?? '');
  const data: Frontmatter = {};
  if (raw !== null && typeof raw === 'object') {
    const fields: Record<string, unknown> = Object.fromEntries(Object.entries(raw));
    for (const key of KEYS) {
      const value = fields[key];
      if (value === undefined) continue;
      if (typeof value !== FIELDS[key]) {
        throw new TypeError(`frontmatter "${key}" must be a ${FIELDS[key]}, got ${JSON.stringify(value)}`);
      }
      Object.assign(data, { [key]: value });
    }
  }
  return { data, body: source.slice(match[0].length) };
}
