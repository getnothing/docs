import { CaretLeftIcon, CaretRightIcon } from '@getnothing/icons';

import { prevNext, type SidebarNode } from '../content/navigation.ts';
import { useI18n } from '../i18n/context.tsx';
import { withBase } from '../url.ts';

/** Links to the previous and next pages in sidebar order. */
export function PrevNext({ sidebar, route, base }: { sidebar: SidebarNode[]; route: string; base: string }) {
  const { prev, next } = prevNext(sidebar, route);
  const text = useI18n().messages.pagination;
  if (!prev?.route && !next?.route) return null;
  return (
    <nav className="nd-prev-next" aria-label={text.label}>
      {prev?.route && (
        <a rel="prev" href={withBase(base, prev.route)} aria-label={text.previousPage(prev.label)} data-dir="prev">
          <span className="nd-prev-next-dir">
            <CaretLeftIcon aria-hidden /> {text.previous}
          </span>
          <span className="nd-prev-next-title">{prev.label}</span>
        </a>
      )}
      {next?.route && (
        <a rel="next" href={withBase(base, next.route)} aria-label={text.nextPage(next.label)} data-dir="next">
          <span className="nd-prev-next-dir">
            {text.next} <CaretRightIcon aria-hidden />
          </span>
          <span className="nd-prev-next-title">{next.label}</span>
        </a>
      )}
    </nav>
  );
}
