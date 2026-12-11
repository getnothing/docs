import { execFile } from 'node:child_process';
import { dirname } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

/** ISO date of the last commit that touched `file`, or `null` (untracked, no history, not a repository). */
export async function lastUpdated(file: string): Promise<string | null> {
  try {
    const { stdout } = await run('git', ['log', '-1', '--format=%cI', '--', file], { cwd: dirname(file) });
    const date = stdout.trim();
    return date === '' ? null : date;
  } catch {
    return null;
  }
}
