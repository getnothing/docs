'use client';

import { CaretDownIcon } from '@getnothing/icons';
import { Button, Popover, PopoverContent, PopoverTrigger } from '@getnothing/ui';
import { useEffect, useState } from 'react';

import type { TocItem } from '../config/types.ts';
import { useI18n } from '../i18n/context.tsx';

/** The heading the reader is on: the first one, in document order, inside the top third of the viewport. */
function useActiveHeading(items: TocItem[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const visible = new Map<string, boolean>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting);
        const first = items.find((item) => visible.get(item.id));
        if (first) setActive(first.id);
      },
      { rootMargin: '0px 0px -66% 0px' },
    );
    for (const item of items) {
      const heading = document.getElementById(item.id);
      if (heading) observer.observe(heading);
    }
    return () => observer.disconnect();
  }, [items]);
  return active;
}

function TocList({ items, onNavigate }: { items: TocItem[]; onNavigate?: () => void }) {
  const active = useActiveHeading(items);
  const { title } = useI18n().messages.toc;
  return (
    <nav className="nd-toc" aria-label={title}>
      <p className="nd-toc-title" aria-hidden>
        {title}
      </p>
      <ul>
        {items.map((item) => (
          <li key={item.id} data-depth={item.depth}>
            <a href={`#${item.id}`} aria-current={item.id === active ? 'location' : undefined} onClick={onNavigate}>
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The page's headings with a scroll spy. Left out for pages with fewer than two headings. */
export function Toc({ items }: { items: TocItem[] }) {
  if (items.length < 2) return null;
  return <TocList items={items} />;
}

/** The table of contents behind a button, shown above the content where the TOC column does not fit. */
export function TocPopover({ items }: { items: TocItem[] }) {
  const [open, setOpen] = useState(false);
  const { title } = useI18n().messages.toc;
  if (items.length < 2) return null;
  return (
    <div className="nd-toc-inline">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" endIcon={<CaretDownIcon />}>
            {title}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="nd-toc-popover" aria-label={title} align="start">
          <TocList items={items} onNavigate={() => setOpen(false)} />
        </PopoverContent>
      </Popover>
    </div>
  );
}
