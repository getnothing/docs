import { spawn, type ChildProcess } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PACKAGE = join(import.meta.dirname, '..');

function copy(): string {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'nothing-docs-dev-')));
  cpSync(join(PACKAGE, 'test', 'fixture'), root, { recursive: true, filter: (path) => !path.includes('node_modules') });
  symlinkSync(join(PACKAGE, 'node_modules'), join(root, 'node_modules'));
  const config = join(root, 'docs.config.ts');
  writeFileSync(config, readFileSync(config, 'utf8').replace('../../src/index.ts', `${PACKAGE}/src/index.ts`));
  return root;
}

async function status(url: string): Promise<number | null> {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(30_000) })).status;
  } catch {
    return null;
  }
}

async function eventually(check: () => Promise<boolean>, timeout = 60_000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await check()) return;
    await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  }
  throw new Error('timed out');
}

/** Starts `nothing-docs dev` as users run it (config loading goes through Node, not Vitest's module runner). */
async function startDev(root: string): Promise<{ url: string; child: ChildProcess }> {
  const child = spawn(process.execPath, [join(PACKAGE, 'src', 'cli.ts'), 'dev', '--root', root, '--port', '0'], {
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const url = await new Promise<string>((resolveUrl, reject) => {
    let output = '';
    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString();
      const match = /nothing docs: (http\S+)/.exec(output);
      if (match?.[1]) resolveUrl(match[1]);
    });
    child.once('exit', () => reject(new Error(`dev exited: ${output}`)));
  });
  return { url, child };
}

describe('dev', () => {
  let child: ChildProcess | undefined;
  afterEach(() => {
    child?.kill();
  });

  test('survives a broken docs.config.ts and picks up the fix', async () => {
    const root = copy();
    const config = join(root, 'docs.config.ts');
    const good = readFileSync(config, 'utf8');
    const server = await startDev(root);
    child = server.child;
    const page = `${server.url}getting-started/`;
    expect(await status(page)).toBe(200);

    writeFileSync(config, `${good}\nexport const broken = ;\n`);
    await new Promise((resolveWait) => setTimeout(resolveWait, 1500));
    expect(await status(page)).toBe(200);

    writeFileSync(config, good.replace("title: '", "title: 'Fixed "));
    await eventually(async () => {
      const response = await fetch(server.url, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
      return (await response?.text())?.includes('Fixed ') ?? false;
    });
  }, 150_000);
});
