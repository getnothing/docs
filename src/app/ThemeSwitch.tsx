'use client';

import { MonitorIcon, MoonIcon, SunIcon } from '@getnothing/icons';
import { IconButton, Tooltip } from '@getnothing/ui';
import { useSyncExternalStore } from 'react';

import { MODE_KEY, MODES, type Mode } from './theme-script.ts';

const NEXT: Record<Mode, Mode> = { system: 'light', light: 'dark', dark: 'system' };
const ICONS = { system: MonitorIcon, light: SunIcon, dark: MoonIcon };
const listeners = new Set<() => void>();

const isMode = (value: unknown): value is Mode => MODES.some((mode) => mode === value);

function read(): Mode {
  const mode = document.documentElement.getAttribute('data-nt-mode');
  return isMode(mode) ? mode : 'system';
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function apply(mode: Mode) {
  document.documentElement.setAttribute('data-nt-mode', mode);
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // Storage blocked: the mode lasts until the next page load.
  }
  for (const listener of listeners) listener();
}

/** Cycles the colour mode: system → light → dark. */
export function ThemeSwitch() {
  const mode = useSyncExternalStore(subscribe, read, () => 'system' as const);
  const label = `Colour mode: ${mode}`;
  const ModeIcon = ICONS[mode];
  return (
    <Tooltip content={`Switch to ${NEXT[mode]}`}>
      <IconButton variant="ghost" aria-label={label} onClick={() => apply(NEXT[mode])}>
        <ModeIcon />
      </IconButton>
    </Tooltip>
  );
}
