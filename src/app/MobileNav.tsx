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

/** The sidebar in a dialog, for viewports too narrow for the sidebar column. */
export function MobileNav({ nodes, route, base }: { nodes: SidebarNode[]; route: string; base: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <IconButton className="nd-menu" variant="ghost" aria-label="Menu">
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
          <Sidebar nodes={nodes} route={route} base={base} onNavigate={() => setOpen(false)} />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
