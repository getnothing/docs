import { ChatCenteredTextIcon, InfoIcon, LightbulbIcon, WarningIcon, WarningOctagonIcon } from '@getnothing/icons';
import type { ComponentType, ReactNode } from 'react';

export type CalloutType = 'note' | 'tip' | 'important' | 'warning' | 'caution';

const KINDS: Record<CalloutType, { label: string; Icon: ComponentType<{ 'aria-hidden'?: boolean }> }> = {
  note: { label: 'Note', Icon: InfoIcon },
  tip: { label: 'Tip', Icon: LightbulbIcon },
  important: { label: 'Important', Icon: ChatCenteredTextIcon },
  warning: { label: 'Warning', Icon: WarningIcon },
  caution: { label: 'Caution', Icon: WarningOctagonIcon },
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
  const { label, Icon } = Object.hasOwn(KINDS, type) ? KINDS[type] : KINDS.note;
  const name = title ?? label;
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
