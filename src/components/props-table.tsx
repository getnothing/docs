import type { ReactNode } from 'react';

import { useI18n } from '../i18n/context.tsx';
import { TableScroll } from './table-scroll.tsx';

export interface PropRow {
  name: string;
  type: string;
  default?: string | undefined;
  required?: boolean | undefined;
  description: string;
}

/** `inline code` in descriptions becomes <code>. */
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`)/).map((part, index) =>
    part.startsWith('`') && part.endsWith('`') && part.length > 1 ? (
      // oxlint-disable-next-line react/no-array-index-key -- fragments of one immutable string
      <code key={index}>{part.slice(1, -1)}</code>
    ) : (
      part
    ),
  );
}

/** The props of a component part: name, type, default and description. */
export function PropsTable({ rows, label }: { rows: PropRow[]; label?: string }) {
  const text = useI18n().messages.components;
  return (
    <TableScroll label={label ?? text.props}>
      <table className="nd-props">
        <thead>
          <tr>
            <th scope="col">{text.columns.prop}</th>
            <th scope="col">{text.columns.type}</th>
            <th scope="col">{text.columns.default}</th>
            <th scope="col">{text.columns.description}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name}>
              <th scope="row">
                <code>{row.name}</code>
                {row.required && <span className="nd-required"> (required)</span>}
              </th>
              <td>
                <code>{row.type}</code>
              </td>
              <td>{row.default ? <code>{row.default}</code> : <span aria-label="none">—</span>}</td>
              <td>{inline(row.description)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}
