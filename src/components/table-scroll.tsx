import type { ReactNode } from 'react';

/**
 * A wide table scrolls sideways in its own region. The region takes focus (WCAG 2.1.1), so keyboard users can scroll
 * it, and has a name, so screen readers announce what it holds.
 */
export function TableScroll({ label = 'Table', children }: { label?: string; children: ReactNode }) {
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be focusable
    <div className="nd-table-scroll" role="region" aria-label={label} tabIndex={0}>
      {children}
    </div>
  );
}
