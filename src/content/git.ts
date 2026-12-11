import { execFile } from 'node:child_process';
import { dirname } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

const shallow = new Map<string, Promise<boolean>>();

/** Whether the repository holding `dir` is a shallow clone, asked once per folder. */
export function isShallow(dir: string): Promise<boolean> {
  const cached = shallow.get(dir);
  if (cached) return cached;
  const answer = run('git', ['rev-parse', '--is-shallow-repository'], { cwd: dir }).then(
    ({ stdout }) => stdout.trim().endsWith('true'),
    () => false,
  );
  shallow.set(dir, answer);
  return answer;
}

/**
 * ISO date of the last commit that touched `file`, or `null` (untracked, no history, not a repository, or a shallow
 * clone, where that commit is often just the one the clone stopped at).
 */
export async function lastUpdated(file: string): Promise<string | null> {
  try {
    if (await isShallow(dirname(file))) return null;
    const { stdout } = await run('git', ['log', '-1', '--format=%cI', '--', file], { cwd: dirname(file) });
    const date = stdout.trim();
    return date === '' ? null : date;
  } catch {
    return null;
  }
}
