'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@getnothing/ui';
import { useSyncExternalStore } from 'react';

import { CodeBlock } from './code-block.tsx';

const MANAGERS = ['pnpm', 'npm', 'yarn', 'bun'] as const;
type Manager = (typeof MANAGERS)[number];
const KEY = 'nd-pm';

let memory: Manager = 'pnpm';
const listeners = new Set<() => void>();

const isManager = (value: unknown): value is Manager => MANAGERS.some((manager) => manager === value);

function read(): Manager {
  try {
    const stored = localStorage.getItem(KEY);
    return isManager(stored) ? stored : memory;
  } catch {
    return memory;
  }
}

function choose(manager: Manager) {
  memory = manager;
  try {
    localStorage.setItem(KEY, manager);
  } catch {
    // Storage blocked (private mode, sandbox): the choice lasts for this page only.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

const VERBS: Record<PackageManagerTabsProps['command'], Record<Manager, string>> = {
  add: { pnpm: 'pnpm add', npm: 'npm install', yarn: 'yarn add', bun: 'bun add' },
  install: { pnpm: 'pnpm install', npm: 'npm install', yarn: 'yarn install', bun: 'bun install' },
  exec: { pnpm: 'pnpm exec', npm: 'npx', yarn: 'yarn', bun: 'bunx' },
  create: { pnpm: 'pnpm create', npm: 'npm create', yarn: 'yarn create', bun: 'bun create' },
};

export interface PackageManagerTabsProps {
  command: 'add' | 'install' | 'exec' | 'create';
  args: string;
  /** Adds `-D` to `add`. */
  dev?: boolean | undefined;
}

/** One command in pnpm, npm, yarn and bun. The reader's choice applies to every instance and is remembered. */
export function PackageManagerTabs({ command, args, dev = false }: PackageManagerTabsProps) {
  const manager = useSyncExternalStore(subscribe, read, () => 'pnpm' as const);
  const line = (pm: Manager) =>
    [VERBS[command][pm], dev && command === 'add' ? '-D' : '', args].filter(Boolean).join(' ');
  return (
    <Tabs className="nd-pm" value={manager} onValueChange={(value) => isManager(value) && choose(value)} size="sm">
      <TabsList aria-label="Package manager">
        {MANAGERS.map((pm) => (
          <TabsTrigger key={pm} value={pm}>
            {pm}
          </TabsTrigger>
        ))}
      </TabsList>
      {MANAGERS.map((pm) => (
        <TabsContent key={pm} value={pm}>
          <CodeBlock>
            <code>{line(pm)}</code>
          </CodeBlock>
        </TabsContent>
      ))}
    </Tabs>
  );
}
