import { Button } from '@getnothing/ui';

export function NotFound({ base }: { base: string }) {
  return (
    <div className="nd-not-found">
      <p className="nd-not-found-code">404</p>
      <h1>Page not found</h1>
      <p>This page does not exist or has moved. The search may find what you were looking for.</p>
      <Button asChild>
        <a href={base}>Back to the home page</a>
      </Button>
    </div>
  );
}
