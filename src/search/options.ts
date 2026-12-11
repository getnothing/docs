import type { Options } from 'minisearch';

export interface SearchDocument {
  /** `route` or `route#anchor`. */
  id: string;
  route: string;
  pageTitle: string;
  heading: string | null;
  anchor: string | null;
  text: string;
}

/** Shared by the build (indexing) and the browser (loading): both must agree. */
export const INDEX_OPTIONS: Options<SearchDocument> = {
  idField: 'id',
  fields: ['pageTitle', 'heading', 'text'],
  storeFields: ['route', 'pageTitle', 'heading', 'anchor', 'text'],
};
