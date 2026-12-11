import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// `src/node` when run from source (tests), `dist/node` once built: files of the package are found relative to here.
const PACKAGE_SRC = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Absolute path of a file of this package, e.g. `packageFile('app/entry-client')` → `…/dist/app/entry-client.js`. */
export function packageFile(path: string): string {
  for (const extension of ['', '.js', '.tsx', '.ts']) {
    const candidate = join(PACKAGE_SRC, path + extension);
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(`@getnothing/docs is missing ${path}: reinstall the package`);
}
