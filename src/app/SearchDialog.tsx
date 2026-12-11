'use client';

import { MagnifyingGlassIcon } from '@getnothing/icons';
import { Button, Dialog, DialogContent, DialogTitle, DialogTrigger, Input } from '@getnothing/ui';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { useI18n } from '../i18n/context.tsx';
import type { SearchHit, SearchResultGroup } from '../search/client.ts';
import { withBase } from '../url.ts';

type Search = (query: string) => SearchResultGroup[];
type Status = 'idle' | 'loading' | 'ready' | 'error';

const subscribe = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

/** `excerpt` with every `[start, end)` match wrapped in `<mark>`. */
function highlight(hit: SearchHit): ReactNode[] {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const [start, end] of hit.matches) {
    if (start < cursor) continue;
    parts.push(hit.excerpt.slice(cursor, start), <mark key={start}>{hit.excerpt.slice(start, end)}</mark>);
    cursor = end;
  }
  parts.push(hit.excerpt.slice(cursor));
  return parts;
}

/**
 * The search button and dialog: ⌘K, Ctrl+K, `/` or a `?q=` query open it; the index loads on first open. `index` is the
 * path of the page's locale's index under the base.
 */
export function SearchDialog({ base, index: indexPath = 'search-index.json' }: { base: string; index?: string }) {
  const { messages, formatNumber } = useI18n();
  const text = messages.search;
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState<Status>('idle');
  const search = useRef<Search | null>(null);
  const mac = useSyncExternalStore(subscribe, isMac, () => false);

  const load = () => {
    if (status === 'loading' || status === 'ready') return;
    setStatus('loading');
    import('../search/client.ts')
      .then(async ({ loadIndex }) => {
        const response = await fetch(withBase(base, indexPath));
        if (!response.ok) throw new Error(`search index: HTTP ${response.status}`);
        search.current = loadIndex(await response.text());
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  };

  const show = (next: boolean) => {
    if (next) load();
    setOpen(next);
  };

  // `?q=` opens the search with that query: the address search engines link to (the home's SearchAction).
  const [initial] = useState(() =>
    typeof window === 'undefined' ? '' : (new URLSearchParams(window.location.search).get('q')?.trim() ?? ''),
  );
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || initial === '') return;
    opened.current = true;
    setQuery(initial);
    show(true);
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- once, with the query the page was opened with
  }, [initial]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const shortcut = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey);
      const slash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isTyping(event.target);
      if (!shortcut && !slash) return;
      event.preventDefault();
      show(true);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  });

  const groups = useMemo(
    () => (status === 'ready' && search.current && query.trim() ? search.current(query) : []),
    [status, query],
  );
  const options = groups.flatMap((group) => group.hits.map((hit) => ({ group, hit })));
  const optionId = (index: number) => `${listboxId}-${index}`;
  const current = Math.min(active, Math.max(options.length - 1, 0));

  useEffect(() => {
    if (options.length === 0) return;
    document.getElementById(optionId(current))?.scrollIntoView({ block: 'nearest' });
  });

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (options.length === 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current + step + options.length) % options.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      document.getElementById(optionId(current))?.click();
    }
  };

  let message: string;
  if (status === 'error') message = text.unavailable;
  else if (!query.trim()) message = '';
  else if (status !== 'ready') message = text.loading;
  else if (options.length === 0) message = text.noResults(query.trim());
  else message = text.resultCount(options.length, formatNumber(options.length));

  let index = -1;
  return (
    <Dialog open={open} onOpenChange={show}>
      <DialogTrigger asChild>
        <Button
          className="nd-search-trigger"
          variant="outline"
          tone="neutral"
          size="sm"
          startIcon={<MagnifyingGlassIcon />}
        >
          <span className="nd-search-label">{text.button}</span>
          <kbd className="nd-kbd nd-search-shortcut" aria-hidden>
            {mac ? '⌘K' : 'Ctrl K'}
          </kbd>
        </Button>
      </DialogTrigger>
      <DialogContent className="nd-search" size="lg" mobileLayout="fullscreen" aria-describedby={undefined}>
        <DialogTitle className="nd-visually-hidden">{text.button}</DialogTitle>
        <div className="nd-search-field">
          <MagnifyingGlassIcon className="nd-search-icon" aria-hidden />
          <Input
            className="nd-search-input"
            role="combobox"
            aria-label={text.placeholder}
            aria-autocomplete="list"
            aria-expanded={options.length > 0}
            aria-controls={listboxId}
            aria-activedescendant={options.length > 0 ? optionId(current) : undefined}
            placeholder={text.placeholder}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <div className="nd-search-results" id={listboxId} role="listbox" aria-label={text.results}>
          {groups.map((group) => (
            <div key={group.route} role="group" aria-label={group.pageTitle} className="nd-search-group">
              <p className="nd-search-page" aria-hidden>
                {group.pageTitle}
              </p>
              {group.hits.map((hit) => {
                index += 1;
                const position = index;
                const href = withBase(base, group.route) + (hit.anchor ? `#${hit.anchor}` : '');
                return (
                  <a
                    key={hit.id}
                    id={optionId(position)}
                    role="option"
                    aria-selected={position === current}
                    className="nd-search-option"
                    href={href}
                    tabIndex={-1}
                    onClick={() => setOpen(false)}
                    onMouseMove={() => setActive(position)}
                  >
                    <span className="nd-search-heading">{hit.heading ?? group.pageTitle}</span>
                    <span className="nd-search-excerpt">{highlight(hit)}</span>
                  </a>
                );
              })}
            </div>
          ))}
        </div>
        <p className="nd-search-status" role="status">
          {message}
        </p>
      </DialogContent>
    </Dialog>
  );
}
