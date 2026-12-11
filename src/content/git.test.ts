import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { lastUpdated, lineDates } from './git.ts';

function repo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'nothing-docs-git-'));
  const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, stdio: 'ignore' });
  git('init', '-q');
  writeFileSync(join(dir, 'tracked.md'), 'x');
  git('add', '.');
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.com',
    'commit',
    '-q',
    '-m',
    'init',
    '--date',
    '2026-01-02T03:04:05Z',
  );
  return dir;
}

describe('lastUpdated', () => {
  test('returns null in a shallow clone, where the last commit may not be the right one', async () => {
    const source = repo();
    const clone = mkdtempSync(join(tmpdir(), 'nothing-docs-shallow-'));
    execFileSync('git', ['clone', '-q', '--depth', '1', `file://${source}`, clone], { stdio: 'ignore' });
    await expect(lastUpdated(join(clone, 'tracked.md'))).resolves.toBeNull();
  });

  test('returns the date of the last commit touching the file', async () => {
    const dir = repo();
    const date = await lastUpdated(join(dir, 'tracked.md'));
    expect(date).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  test('returns null for an untracked file', async () => {
    const dir = repo();
    writeFileSync(join(dir, 'new.md'), 'x');
    await expect(lastUpdated(join(dir, 'new.md'))).resolves.toBeNull();
  });

  test('returns null outside a git repository', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'nothing-docs-nogit-'));
    writeFileSync(join(dir, 'a.md'), 'x');
    await expect(lastUpdated(join(dir, 'a.md'))).resolves.toBeNull();
  });
});

describe('lineDates', () => {
  test('dates each line by the commit that wrote it', async () => {
    const dir = repo();
    const commit = (date: string) =>
      execFileSync(
        'git',
        ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qam', 'more', '--date', date],
        { cwd: dir, stdio: 'ignore', env: { ...process.env, GIT_COMMITTER_DATE: date } },
      );
    writeFileSync(join(dir, 'tracked.md'), '# Changelog\n\n## 1.0.0\n');
    commit('2026-03-04T05:06:07+01:00');
    writeFileSync(join(dir, 'tracked.md'), '# Changelog\n\n## 1.1.0\n\n## 1.0.0\n');
    commit('2026-05-06T07:08:09-02:30');
    const dates = await lineDates(join(dir, 'tracked.md'));
    expect(dates.get(3)).toBe('2026-05-06T07:08:09-02:30');
    expect(dates.get(5)).toBe('2026-03-04T05:06:07+01:00');
  });

  test('is empty outside a repository', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'nothing-docs-nogit-'));
    writeFileSync(join(dir, 'a.md'), 'x');
    expect((await lineDates(join(dir, 'a.md'))).size).toBe(0);
  });
});
