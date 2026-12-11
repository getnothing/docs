import { cx } from '@getnothing/ui';
import type { ComponentProps } from 'react';

/** A key or a shortcut, e.g. `<Kbd>⌘K</Kbd>`. */
export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return <kbd className={cx('nd-kbd', className)} {...props} />;
}
