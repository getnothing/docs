import { Tabs, TabsContent, TabsList, TabsTrigger } from '@getnothing/ui';
import { Children, type ReactNode } from 'react';

import { useI18n } from '../i18n/context.tsx';

export interface CodeGroupProps {
  /** One title per child block, in order. */
  titles: string[];
  /** Accessible name of the tab list (default: "Code examples" in the page's language). */
  label?: string | undefined;
  children?: ReactNode;
}

/** Several code blocks behind tabs, e.g. the same setup for three agents. */
export function CodeGroup({ titles, label, children }: CodeGroupProps) {
  const fallback = useI18n().messages.components.codeExamples;
  const blocks = Children.toArray(children);
  return (
    <Tabs className="nd-code-group" defaultValue="0" size="sm">
      <TabsList aria-label={label ?? fallback}>
        {titles.map((title, index) => (
          <TabsTrigger key={title} value={String(index)}>
            {title}
          </TabsTrigger>
        ))}
      </TabsList>
      {blocks.map((block, index) => (
        <TabsContent key={titles[index] ?? index} value={String(index)}>
          {block}
        </TabsContent>
      ))}
    </Tabs>
  );
}
