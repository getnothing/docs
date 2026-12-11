'use client';

import { CaretRightIcon } from '@getnothing/icons';
import { useId, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';

import type { SidebarNode } from '../content/navigation.ts';
import { useI18n } from '../i18n/context.tsx';
import { withBase } from '../url.ts';

const SCROLL_KEY = 'nd-sidebar';

interface SidebarProps {
  nodes: SidebarNode[];
  route: string;
  base: string;
  /** Called after a link is followed, e.g. to close the mobile drawer. */
  onNavigate?: (() => void) | undefined;
}

const contains = (node: SidebarNode, route: string): boolean =>
  node.route === route || (node.children ?? []).some((child) => contains(child, route));

/** The docs navigation. Keeps its scroll position across page loads. */
export function Sidebar({ nodes, route, base, onNavigate }: SidebarProps) {
  const nav = useRef<HTMLElement>(null);
  const { messages } = useI18n();

  useLayoutEffect(() => {
    try {
      const saved = Number(sessionStorage.getItem(SCROLL_KEY));
      if (nav.current && saved > 0) nav.current.scrollTop = saved;
    } catch {
      // Storage blocked: start at the top.
    }
  }, []);

  const onClick = (event: MouseEvent<HTMLElement>) => {
    if (!(event.target instanceof Element) || !event.target.closest('a')) return;
    try {
      sessionStorage.setItem(SCROLL_KEY, String(nav.current?.scrollTop ?? 0));
    } catch {
      // Storage blocked: the position is lost.
    }
    onNavigate?.();
  };

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- delegated: only reacts to links, which handle the keyboard themselves
    <nav ref={nav} className="nd-sidebar" aria-label={messages.sidebar.label} onClick={onClick}>
      <Items nodes={nodes} route={route} base={base} />
    </nav>
  );
}

function Items({ nodes, route, base }: Omit<SidebarProps, 'onNavigate'>) {
  return (
    <ul className="nd-sidebar-list">
      {nodes.map((node) => (
        <li key={node.route ?? node.label}>
          {node.children ? (
            <Group node={node} route={route} base={base} />
          ) : (
            <PageLink node={node} route={route} base={base} />
          )}
        </li>
      ))}
    </ul>
  );
}

function PageLink({ node, route, base }: { node: SidebarNode; route: string; base: string }) {
  if (!node.route) return <span className="nd-sidebar-text">{node.label}</span>;
  return (
    <a
      className="nd-sidebar-link"
      href={withBase(base, node.route)}
      aria-current={node.route === route ? 'page' : undefined}
    >
      {node.label}
    </a>
  );
}

function Group({ node, route, base }: { node: SidebarNode; route: string; base: string }) {
  const id = useId();
  const { messages } = useI18n();
  const [open, setOpen] = useState(() => contains(node, route));
  const toggle = (
    <button
      type="button"
      className="nd-sidebar-toggle"
      aria-expanded={open}
      aria-controls={id}
      aria-label={node.route ? messages.sidebar.showPages(node.label) : undefined}
      onClick={() => setOpen(!open)}
    >
      {!node.route && <span>{node.label}</span>}
      <CaretRightIcon className="nd-sidebar-caret" aria-hidden />
    </button>
  );
  return (
    <>
      <div className="nd-sidebar-group" data-state={open ? 'open' : 'closed'}>
        {node.route && <PageLink node={node} route={route} base={base} />}
        {toggle}
      </div>
      <div id={id} hidden={!open}>
        <Items nodes={node.children ?? []} route={route} base={base} />
      </div>
    </>
  );
}
