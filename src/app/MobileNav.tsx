'use client';

import { ListIcon, XIcon } from '@getnothing/icons';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  IconButton,
} from '@getnothing/ui';
import { useState } from 'react';

import type { SidebarNode } from '../content/navigation.ts';
import { Sidebar } from './Sidebar.tsx';

export interface HeaderLink {
  label: string;
  href: string;
  current: boolean;
}

/** The header links (`nav` in the config). */
export function HeaderLinks({ links }: { links: HeaderLink[] }) {
  return (
    <nav className="nd-header-nav" aria-label="Main">
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <a href={link.href} aria-current={link.current ? 'page' : undefined}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

interface MobileNavProps {
  nodes: SidebarNode[];
  route: string;
  base: string;
  links: HeaderLink[];
}

/** The header links and the sidebar in a dialog, for viewports too narrow for them. */
export function MobileNav({ nodes, route, base, links }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <IconButton
          className="nd-menu"
          variant="ghost"
          aria-label="Menu"
          data-nav-only={nodes.length === 0 ? '' : undefined}
        >
          <ListIcon />
        </IconButton>
      </DialogTrigger>
      <DialogContent className="nd-mobile-nav" size="sm" aria-describedby={undefined}>
        <DialogHeader className="nd-mobile-nav-header">
          <DialogTitle>Navigation</DialogTitle>
          <DialogClose asChild>
            <IconButton variant="ghost" size="sm" aria-label="Close">
              <XIcon />
            </IconButton>
          </DialogClose>
        </DialogHeader>
        <DialogBody>
          {links.length > 0 && <HeaderLinks links={links} />}
          {nodes.length > 0 && <Sidebar nodes={nodes} route={route} base={base} onNavigate={() => setOpen(false)} />}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
