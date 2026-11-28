import { Link } from 'react-router-dom';
import { plural } from '../lib/format';
import type { ProfessorSummary } from '../types';

export function ProfessorCard({ professor }: { professor: ProfessorSummary }) {
  const count = Number(professor.ratingCount) || 0;
  const average = Number(professor.averageRating) || 0;
  const ratingText = count > 0 ? average.toFixed(1) : '-';
  const countText = count > 0 ? `${count} ${plural(count, 'rating', 'ratings')}` : 'No ratings yet';

  return (
    <Link className="card professor-item" to={`/professor/${encodeURIComponent(professor.id)}`}>
      <div className="card-body py-3">
        <div className="d-flex justify-content-between align-items-start gap-3">
          <div>
            <h2 className="h6 mb-1">{professor.name}</h2>
            <p className="small text-secondary mb-0">{professor.campus}</p>
            <p className="small text-secondary mb-0">{professor.college}</p>
          </div>
          <div className="text-end">
            <div className="rating-value">{ratingText}</div>
            <p className="small text-secondary mb-0">{countText}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
