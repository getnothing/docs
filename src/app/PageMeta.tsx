import { PencilSimpleIcon } from '@getnothing/icons';

import { useI18n } from '../i18n/context.tsx';

/** "Edit on GitHub" and the last update date, each only when known; the date is written for the page's locale. */
export function PageMeta({ editUrl, updated }: { editUrl: string | null; updated: string | null }) {
  const { messages, formatDate } = useI18n();
  if (!editUrl && !updated) return null;
  return (
    <div className="nd-page-meta">
      {editUrl && (
        <a href={editUrl}>
          <PencilSimpleIcon aria-hidden />
          {messages.page.edit}
        </a>
      )}
      {updated && (
        <p>
          {messages.page.updated} <time dateTime={updated}>{formatDate(new Date(updated))}</time>
        </p>
      )}
    </div>
  );
}
