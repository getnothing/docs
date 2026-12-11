import { PencilSimpleIcon } from '@getnothing/icons';

const DATE = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

/** "Edit on GitHub" and the last update date, each only when known. */
export function PageMeta({ editUrl, updated }: { editUrl: string | null; updated: string | null }) {
  if (!editUrl && !updated) return null;
  return (
    <div className="nd-page-meta">
      {editUrl && (
        <a href={editUrl}>
          <PencilSimpleIcon aria-hidden />
          Edit on GitHub
        </a>
      )}
      {updated && (
        <p>
          Updated <time dateTime={updated}>{DATE.format(new Date(updated))}</time>
        </p>
      )}
    </div>
  );
}
