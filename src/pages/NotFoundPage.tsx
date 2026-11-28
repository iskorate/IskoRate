import { Link } from 'react-router-dom';
import { usePageMeta } from '../lib/usePageMeta';

export function NotFoundPage() {
  usePageMeta('Page not found | IskoRate');

  return (
    <div className="row justify-content-center">
      <div className="col-lg-6 text-center">
        <h1 className="h3 mb-2">Page not found</h1>
        <p className="text-secondary mb-4">That page does not exist on IskoRate.</p>
        <Link className="btn btn-brand" to="/">
          Back to search
        </Link>
      </div>
    </div>
  );
}
