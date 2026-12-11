'use client';

import { CheckIcon, CopyIcon } from '@getnothing/icons';
import { IconButton, Tooltip, cx } from '@getnothing/ui';
import { type ComponentProps, useEffect, useRef, useState, useSyncExternalStore } from 'react';

import { useI18n } from '../i18n/context.tsx';

const subscribe = () => () => {};
const hasClipboard = () => {
  // Undefined outside secure contexts and in some embedded browsers, whatever the DOM typings say.
  const clipboard: Clipboard | undefined = typeof navigator === 'undefined' ? undefined : navigator.clipboard;
  return clipboard !== undefined;
};

/** A code block (the MDX `pre`) with a copy button where the clipboard API exists. */
export function CodeBlock({ className, children, ...props }: ComponentProps<'pre'>) {
  const pre = useRef<HTMLPreElement>(null);
  const canCopy = useSyncExternalStore(subscribe, hasClipboard, () => false);
  const [copied, setCopied] = useState(false);
  const text = useI18n().messages.components;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await navigator.clipboard.writeText(pre.current?.textContent ?? '');
    setCopied(true);
  };

  const label = copied ? text.copied : text.copyCode;
  return (
    <div className="nd-code">
      {/* Focusable, so keyboard users can scroll long lines (WCAG 2.1.1). */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region must be focusable */}
      <pre ref={pre} className={cx('nd-code-pre', className)} tabIndex={0} {...props}>
        {children}
      </pre>
      {canCopy && (
        <Tooltip content={label} side="left">
          <IconButton className="nd-code-copy" variant="ghost" size="sm" aria-label={label} onClick={() => void copy()}>
            {copied ? <CheckIcon /> : <CopyIcon />}
          </IconButton>
        </Tooltip>
      )}
    </div>
  );
}
