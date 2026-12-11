import MiniSearch from 'minisearch';

import { INDEX_OPTIONS, type SearchDocument } from './options.ts';

export interface SearchHit {
  id: string;
  heading: string | null;
  anchor: string | null;
  excerpt: string;
  /** `[start, end)` offsets of matched words inside `excerpt`. */
  matches: Array<[number, number]>;
}

export interface SearchResultGroup {
  route: string;
  pageTitle: string;
  hits: SearchHit[];
}

const MAX_GROUPS = 8;
const MAX_HITS = 4;
const EXCERPT = 160;

function escape(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function excerpt(text: string, terms: string[]): Pick<SearchHit, 'excerpt' | 'matches'> {
  const pattern = terms.length > 0 ? new RegExp(terms.map(escape).join('|'), 'gi') : null;
  const first = pattern ? text.search(pattern) : -1;
  const end = Math.min(text.length, (first <= 40 ? 0 : first - 40) + EXCERPT);
  const start = Math.max(0, end - EXCERPT);
  let value = text.slice(start, end);
  if (start > 0) value = `…${value.slice(1)}`;
  if (end < text.length) value = `${value.slice(0, -1)}…`;
  const matches: Array<[number, number]> = [];
  if (pattern) {
    for (const match of value.matchAll(pattern)) matches.push([match.index, match.index + match[0].length]);
  }
  return { excerpt: value, matches };
}

/** Loads a serialised index and returns a search function: grouped by page, best first. */
export function loadIndex(json: string): (query: string) => SearchResultGroup[] {
  const index = MiniSearch.loadJSON<SearchDocument>(json, INDEX_OPTIONS);
  return (query) => {
    if (query.trim() === '') return [];
    const results = index.search(query, {
      prefix: true,
      fuzzy: 0.2,
      boost: { pageTitle: 3, heading: 2 },
      combineWith: 'AND',
    });
    const groups = new Map<string, SearchResultGroup>();
    for (const result of results) {
      const route = String(result.route);
      let group = groups.get(route);
      if (!group) {
        if (groups.size === MAX_GROUPS) continue;
        group = { route, pageTitle: String(result.pageTitle), hits: [] };
        groups.set(route, group);
      }
      if (group.hits.length === MAX_HITS) continue;
      const terms = [...new Set([...result.terms, ...query.trim().split(/\s+/)])].filter((term) => term.length > 1);
      group.hits.push({
        id: String(result.id),
        heading: typeof result.heading === 'string' ? result.heading : null,
        anchor: typeof result.anchor === 'string' ? result.anchor : null,
        ...excerpt(String(result.text), terms),
      });
    }
    return [...groups.values()];
  };
}
