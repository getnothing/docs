import { Button } from '@getnothing/ui';

import { useI18n } from '../i18n/context.tsx';

/** The 404 page, in the locale of its URL; `home` is that locale's home. */
export function NotFound({ home }: { home: string }) {
  const { messages } = useI18n();
  return (
    <div className="nd-not-found">
      <p className="nd-not-found-code">404</p>
      <h1>{messages.notFound.title}</h1>
      <p>{messages.notFound.text}</p>
      <Button asChild>
        <a href={home}>{messages.notFound.back}</a>
      </Button>
    </div>
  );
}
