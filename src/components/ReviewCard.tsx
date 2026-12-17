import { Link } from 'react-router-dom';
import { ArrowUpRight, Star, ThumbsUp } from 'lucide-react';

import { cn } from '@/lib/utils';
import { formatDate } from '../lib/format';
import type { PublishedRating } from '../types';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

type ProfessorRef = {
  id: string;
  name: string;
  campus: string;
  college: string;
};

type ReviewCardProps = {
  rating: PublishedRating;
  professor?: ProfessorRef;
  showProfessor?: boolean;
  voted?: boolean;
  voting?: boolean;
  onUpvote?: (ratingId: string) => void;
  className?: string;
};

export function ReviewCard({
  rating,
  professor,
  showProfessor = false,
  voted = false,
  voting = false,
  onUpvote,
  className,
}: ReviewCardProps) {
  return (
    <article
      className={cn(
        'rounded-lg border border-border bg-card p-5 transition-colors hover:border-foreground/20',
        className,
      )}
    >
      {showProfessor && professor ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border/70 pb-3">
          <Link
            className="group inline-flex min-w-0 items-center gap-1.5 font-serif text-lg leading-tight wrap-anywhere transition-colors hover:text-gold"
            to={`/professor/${encodeURIComponent(professor.id)}`}
          >
            {professor.name}
            <ArrowUpRight
              className="size-4 shrink-0 text-gold transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
          <span className="text-xs text-muted-foreground">
            {professor.campus} <span className="mx-1 text-border">/</span> {professor.college}
          </span>
        </div>
      ) : null}

      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="gold" className="gap-1">
            <Star className="size-3 fill-gold" aria-hidden="true" />
            {rating.stars} / 5
          </Badge>
          <span className="text-sm text-muted-foreground">{rating.subject}</span>
        </div>
        <span className="text-xs text-muted-foreground">{formatDate(rating.createdAt)}</span>
      </div>

      <p className="mb-4 text-sm leading-relaxed whitespace-pre-line">{rating.comment}</p>

      {onUpvote ? (
        <Button
          variant="outline"
          size="sm"
          type="button"
          disabled={voted || voting}
          onClick={() => onUpvote(rating.id)}
        >
          <ThumbsUp aria-hidden="true" />
          Helpful ({rating.upvoteCount})
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">
          {rating.upvoteCount} {rating.upvoteCount === 1 ? 'student' : 'students'} found this
          helpful
        </p>
      )}
    </article>
  );
}
