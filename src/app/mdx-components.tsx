import * as ui from '@getnothing/ui';
import type { ComponentProps } from 'react';

import { Callout } from '../components/callout.tsx';
import { CodeBlock } from '../components/code-block.tsx';
import { CodeGroup } from '../components/code-group.tsx';
import { Kbd } from '../components/kbd.tsx';
import { PackageManagerTabs } from '../components/package-manager-tabs.tsx';
import { PropsTable } from '../components/props-table.tsx';
import { Steps } from '../components/steps.tsx';
import { StoryPreview } from '../components/story-preview.tsx';
import { TableScroll } from '../components/table-scroll.tsx';

// Every component of @getnothing/ui is usable in MDX without an import; helpers such as `cx` are left out.
const uiComponents = Object.fromEntries(Object.entries(ui).filter(([name]) => /^[A-Z]/.test(name)));

export const mdxComponents: Record<string, unknown> = {
  ...uiComponents,
  Callout,
  CodeBlock,
  CodeGroup,
  Kbd,
  PackageManagerTabs,
  PropsTable,
  Steps,
  StoryPreview,
  pre: CodeBlock,
  table: ({ 'data-label': label, ...props }: ComponentProps<'table'> & { 'data-label'?: string }) => (
    <TableScroll label={label}>
      <table {...props} />
    </TableScroll>
  ),
  TableScroll,
  // Images below the title load when they near the viewport, and decode off the main thread.
  img: (props: ComponentProps<'img'>) => <img loading="lazy" decoding="async" alt="" {...props} />,
};
