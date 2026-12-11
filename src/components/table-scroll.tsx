import type { ReactNode } from 'react';

import { useI18n } from '../i18n/context.tsx';

/**
 * A wide table scrolls sideways in its own region. The region takes focus (WCAG 2.1.1), so keyboard users can scroll
 * it, and has a name, so screen readers announce what it holds.
 */
export function TableScroll({ label, children }: { label?: string | undefined; children: ReactNode }) {
  const fallback = useI18n().messages.components.table;
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be focusable
    <div className="nd-table-scroll" role="region" aria-label={label ?? fallback} tabIndex={0}>
      {children}
    </div>
  );
}
