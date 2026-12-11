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

/**
 * The commit date of each line of `file` (1-based line → ISO date), from `git blame`; empty when unknown (see
 * `lastUpdated`). Lines not committed yet carry the time of the call.
 */
export async function lineDates(file: string): Promise<Map<number, string>> {
  const dates = new Map<number, string>();
  try {
    if (await isShallow(dirname(file))) return dates;
    const { stdout } = await run('git', ['blame', '--line-porcelain', '--', file], {
      cwd: dirname(file),
      maxBuffer: 64 * 1024 * 1024,
    });
    let line = 0;
    let time = 0;
    let zone = '+0000';
    for (const row of stdout.split('\n')) {
      const header = /^[\da-f]{40} \d+ (\d+)/.exec(row);
      if (header) line = Number(header[1]);
      else if (row.startsWith('committer-time ')) time = Number(row.slice('committer-time '.length));
      else if (row.startsWith('committer-tz ')) zone = row.slice('committer-tz '.length);
      else if (row.startsWith('\t')) dates.set(line, isoDate(time, zone));
    }
  } catch {
    dates.clear();
  }
  return dates;
}

/** `2026-01-02T03:04:05+01:00` from a Unix time and a `+0100` zone. */
function isoDate(seconds: number, zone: string): string {
  const sign = zone.startsWith('-') ? -1 : 1;
  const offset = sign * (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(3, 5)));
  const local = new Date((seconds + offset * 60) * 1000).toISOString().slice(0, 19);
  const hours = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
  const minutes = String(Math.abs(offset) % 60).padStart(2, '0');
  return `${local}${sign < 0 ? '-' : '+'}${hours}:${minutes}`;
}
