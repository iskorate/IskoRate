import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

import { plural } from '../lib/format';
import type { ProfessorSummary } from '../types';

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((word) => /^[A-Za-z]/.test(word))
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
}

export function ProfessorCard({ professor }: { professor: ProfessorSummary }) {
  const count = Number(professor.ratingCount) || 0;
  const average = Number(professor.averageRating) || 0;

  return (
    <Link
      className="group flex h-full min-w-0 flex-col justify-between gap-4 rounded-lg border border-border bg-card p-5 transition-all outline-none hover:-translate-y-0.5 hover:border-foreground/35 hover:shadow-[4px_4px_0_0_var(--border)] focus-visible:ring-ring/40 focus-visible:ring-[3px]"
      to={`/professor/${encodeURIComponent(professor.id)}`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded border border-foreground/25 bg-background font-serif text-sm text-foreground">
          {initials(professor.name)}
        </div>
        <div className="min-w-0">
          <h3 className="text-lg leading-tight wrap-anywhere">{professor.name}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{professor.campus}</p>
          <p className="text-xs text-muted-foreground">{professor.college}</p>
        </div>
      </div>

      <div className="flex items-end justify-between gap-3 border-t border-border/70 pt-3">
        <div>
          <div className="flex items-baseline gap-1">
            {count > 0 ? (
              <>
                <span className="text-2xl leading-none font-semibold tabular-nums">
                  {average.toFixed(1)}
                </span>
                <span className="text-xs text-muted-foreground">/ 5</span>
              </>
            ) : (
              <span className="text-sm font-medium text-muted-foreground">Unrated</span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {count > 0 ? `${count} ${plural(count, 'review', 'reviews')}` : 'No reviews yet'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-gold">
          View profile
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
