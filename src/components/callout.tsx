import { ChatCenteredTextIcon, InfoIcon, LightbulbIcon, WarningIcon, WarningOctagonIcon } from '@getnothing/icons';
import type { ComponentType, ReactNode } from 'react';

import { useI18n } from '../i18n/context.tsx';

export type CalloutType = 'note' | 'tip' | 'important' | 'warning' | 'caution';

const ICONS: Record<CalloutType, ComponentType<{ 'aria-hidden'?: boolean }>> = {
  note: InfoIcon,
  tip: LightbulbIcon,
  important: ChatCenteredTextIcon,
  warning: WarningIcon,
  caution: WarningOctagonIcon,
};

export interface CalloutProps {
  type?: CalloutType | undefined;
  /** Replaces the type's label ("Note", "Tip"…) as visible title and accessible name. */
  title?: string | undefined;
  children?: ReactNode;
}

/** An aside for a note, tip or warning. GitHub alerts (`> [!NOTE]`) in Markdown render as this. */
export function Callout({ type = 'note', title, children }: CalloutProps) {
  // `type` comes from Markdown at runtime: an unknown value falls back to a note.
  const { messages } = useI18n();
  const kind = Object.hasOwn(ICONS, type) ? type : 'note';
  const Icon = ICONS[kind];
  const name = title ?? messages.components[kind];
  return (
    <aside className="nd-callout" role="note" aria-label={name} data-type={type}>
      <p className="nd-callout-title">
        <Icon aria-hidden />
        <span>{name}</span>
      </p>
      <div className="nd-callout-body">{children}</div>
    </aside>
  );
}
