import { CaretLeftIcon, CaretRightIcon } from '@getnothing/icons';

import { prevNext, type SidebarNode } from '../content/navigation.ts';
import { withBase } from '../url.ts';

/** Links to the previous and next pages in sidebar order. */
export function PrevNext({ sidebar, route, base }: { sidebar: SidebarNode[]; route: string; base: string }) {
  const { prev, next } = prevNext(sidebar, route);
  if (!prev?.route && !next?.route) return null;
  return (
    <nav className="nd-prev-next" aria-label="Previous and next pages">
      {prev?.route && (
        <a rel="prev" href={withBase(base, prev.route)} aria-label={`Previous: ${prev.label}`} data-dir="prev">
          <span className="nd-prev-next-dir">
            <CaretLeftIcon aria-hidden /> Previous
          </span>
          <span className="nd-prev-next-title">{prev.label}</span>
        </a>
      )}
      {next?.route && (
        <a rel="next" href={withBase(base, next.route)} aria-label={`Next: ${next.label}`} data-dir="next">
          <span className="nd-prev-next-dir">
            Next <CaretRightIcon aria-hidden />
          </span>
          <span className="nd-prev-next-title">{next.label}</span>
        </a>
      )}
    </nav>
  );
}
