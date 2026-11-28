import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';

import { Button } from '../components/ui/button';
import { usePageMeta } from '../lib/usePageMeta';

export function NotFoundPage() {
  usePageMeta('Page not found | IskoRate');

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <span className="mx-auto mb-5 flex size-12 items-center justify-center rounded-full border border-border bg-card text-muted-foreground">
        <SearchX className="size-5" aria-hidden="true" />
      </span>
      <p className="eyebrow text-gold">404</p>
      <h1 className="mt-3 text-4xl">Page not found</h1>
      <p className="mt-3 mb-7 text-sm text-muted-foreground">
        That page does not exist on IskoRate.
      </p>
      <Button asChild>
        <Link to="/">Back to search</Link>
      </Button>
    </div>
  );
}
