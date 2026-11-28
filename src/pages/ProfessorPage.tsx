import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';

import { EmptyState } from '../components/EmptyState';
import { Feedback } from '../components/Feedback';
import { ReviewCard } from '../components/ReviewCard';
import { StarRatingInput } from '../components/StarRatingInput';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Textarea } from '../components/ui/textarea';
import { api, errorMessage, isAbortError, ApiError } from '../lib/api';
import { plural } from '../lib/format';
import { getBrowserId, getVotedIds, markVoted } from '../lib/storage';
import type { FeedbackState, ProfessorSummary, PublishedRating } from '../types';

type PageError = {
  title: string;
  detail: string;
};

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={className} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={
            star <= Math.round(value)
              ? 'inline size-4 fill-gold text-gold'
              : 'inline size-4 fill-transparent text-muted-foreground/30'
          }
        />
      ))}
    </span>
  );
}

export function ProfessorPage() {
  const { id } = useParams<{ id: string }>();

  const [professor, setProfessor] = useState<ProfessorSummary | null>(null);
  const [ratings, setRatings] = useState<PublishedRating[]>([]);
  const [voted, setVoted] = useState<Set<string>>(() => new Set(getVotedIds()));
  const [pageError, setPageError] = useState<PageError | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [sortMode, setSortMode] = useState<'newest' | 'upvoted'>('newest');

  const [stars, setStars] = useState(0);
  const [subject, setSubject] = useState('');
  const [comment, setComment] = useState('');
  const [ratingFeedback, setRatingFeedback] = useState<FeedbackState>(null);
  const [commentFeedback, setCommentFeedback] = useState<FeedbackState>(null);
  const [submitting, setSubmitting] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setPageError({
        title: 'No professor was selected.',
        detail: 'Go back to the search page and pick a professor.',
      });
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setPageError(null);
    setCommentsLoading(true);

    Promise.all([
      api<ProfessorSummary>(`/professors/${encodeURIComponent(id)}`, { signal: controller.signal }),
      api<PublishedRating[]>(`/professors/${encodeURIComponent(id)}/ratings`, {
        signal: controller.signal,
      }),
    ])
      .then(([professorData, ratingData]) => {
        setProfessor(professorData);
        setRatings(ratingData);
        setVoted(new Set(getVotedIds()));
        setLoading(false);
        setCommentsLoading(false);
        document.title = `${professorData.name} | IskoRate`;
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setLoading(false);
        setCommentsLoading(false);

        if (error instanceof ApiError && error.status === 404) {
          setPageError({
            title: 'This professor is not on IskoRate.',
            detail: 'The entry may have been removed by an admin. You can add the professor again.',
          });
          return;
        }

        setPageError({
          title: 'Could not load this professor.',
          detail: errorMessage(error),
        });
      });

    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    return () => {
      document.title = 'IskoRate';
    };
  }, []);

  const sortedRatings = useMemo(() => {
    return [...ratings].sort((a, b) => {
      if (sortMode === 'upvoted') {
        const byUpvotes = b.upvoteCount - a.upvoteCount;
        if (byUpvotes !== 0) return byUpvotes;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [ratings, sortMode]);

  async function handleRatingSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRatingFeedback(null);

    if (!professor) return;

    if (!stars) {
      setRatingFeedback({ type: 'danger', message: 'Choose a star rating from 1 to 5.' });
      return;
    }
    if (!subject.trim()) {
      setRatingFeedback({ type: 'danger', message: 'Enter the subject you took.' });
      return;
    }
    if (!comment.trim()) {
      setRatingFeedback({ type: 'danger', message: 'Write a comment about the professor.' });
      return;
    }

    setSubmitting(true);

    try {
      await api(`/professors/${encodeURIComponent(professor.id)}/ratings`, {
        method: 'POST',
        body: { stars, subject: subject.trim(), comment: comment.trim() },
      });

      setStars(0);
      setSubject('');
      setComment('');
      setRatingFeedback({
        type: 'success',
        message:
          'Your rating was submitted and is waiting for review. It will appear here once an admin publishes it.',
      });
    } catch (error) {
      setRatingFeedback({
        type: 'danger',
        message: `Your rating was not saved. ${errorMessage(error)}`,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpvote(ratingId: string) {
    if (voted.has(ratingId) || votingId) return;

    setVotingId(ratingId);
    setCommentFeedback(null);

    try {
      const data = await api<{ upvoteCount: number; added: boolean }>(
        `/ratings/${encodeURIComponent(ratingId)}/upvotes`,
        {
          method: 'POST',
          body: { browserId: getBrowserId() },
        },
      );

      markVoted(ratingId);
      setVoted((current) => new Set(current).add(ratingId));
      setRatings((current) =>
        current.map((rating) =>
          rating.id === ratingId ? { ...rating, upvoteCount: data.upvoteCount } : rating,
        ),
      );
    } catch (error) {
      setCommentFeedback({
        type: 'danger',
        message: `The upvote did not go through. ${errorMessage(error)}`,
      });
    } finally {
      setVotingId(null);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <p className="text-muted-foreground">Loading professor...</p>
      </div>
    );
  }

  if (pageError || !professor) {
    return (
      <div className="mx-auto max-w-4xl">
        <Alert variant="warning">
          <AlertTitle>{pageError?.title ?? 'That professor is not available.'}</AlertTitle>
          <AlertDescription>
            <p>{pageError?.detail ?? 'Go back to the search page and try again.'}</p>
            <Button asChild size="sm" variant="outline" className="mt-3">
              <Link to="/">Back to search</Link>
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const count = Number(professor.ratingCount) || 0;
  const average = Number(professor.averageRating) || 0;

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        to="/"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to search
      </Link>

      <section className="relative overflow-hidden rounded-lg border border-border bg-card p-6 sm:p-8">
        <div className="hero-glow pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="eyebrow text-gold">Professor profile</p>
            <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">{professor.name}</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {professor.campus} <span className="mx-1.5 text-border">/</span> {professor.college}
            </p>
          </div>
          <div className="shrink-0 rounded-lg border border-border bg-background/60 px-5 py-4 sm:text-right">
            {count > 0 ? (
              <div className="font-serif text-4xl leading-none">
                {average.toFixed(1)}
                <span className="ml-1 text-base text-muted-foreground">/ 5</span>
              </div>
            ) : (
              <div className="font-serif text-2xl leading-none text-muted-foreground">Unrated</div>
            )}
            <Stars value={average} className="mt-2 block" />
            <p className="mt-2 text-xs text-muted-foreground">
              {count > 0
                ? `${count} published ${plural(count, 'review', 'reviews')}`
                : 'Be the first to review'}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-5 rounded-lg border border-border bg-card p-6 sm:p-8">
        <p className="eyebrow text-gold">Your experience</p>
        <h2 className="mt-2 text-2xl">Rate this professor</h2>
        <p className="mt-2 mb-5 text-sm leading-relaxed text-muted-foreground">
          Your post goes to the admin review queue first. No name or email is collected.
        </p>
        <Feedback feedback={ratingFeedback} className="mb-5" />
        <form noValidate onSubmit={handleRatingSubmit} className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold tracking-wide text-foreground/80 uppercase">
              Stars
            </legend>
            <StarRatingInput value={stars} onChange={setStars} />
          </fieldset>

          <div className="space-y-2">
            <Label htmlFor="ratingSubject">Subject taken</Label>
            <Input
              id="ratingSubject"
              name="subject"
              type="text"
              maxLength={120}
              required
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ratingComment">Comment</Label>
            <Textarea
              id="ratingComment"
              name="comment"
              rows={4}
              maxLength={1500}
              required
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Talk about teaching, grading, and workload. Personal attacks are rejected.
            </p>
          </div>

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit for review'}
          </Button>
        </form>
      </section>

      <section className="mt-10">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow text-gold">Student comments</p>
            <h2 className="mt-2 text-3xl">What students said</h2>
          </div>
          <Tabs
            value={sortMode}
            onValueChange={(value) => setSortMode(value as 'newest' | 'upvoted')}
          >
            <TabsList aria-label="Sort comments">
              <TabsTrigger value="newest">Newest</TabsTrigger>
              <TabsTrigger value="upvoted">Most upvoted</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <p className="mb-3 text-sm text-muted-foreground">
          {commentsLoading
            ? 'Loading comments...'
            : `${sortedRatings.length} published ${plural(sortedRatings.length, 'comment', 'comments')}`}
        </p>
        <Feedback feedback={commentFeedback} className="mb-3" />

        {!commentsLoading && sortedRatings.length === 0 ? (
          <EmptyState
            className="mb-4"
            title="No published comments yet."
            description="Ratings appear here after an admin reviews them."
          />
        ) : null}

        <div className="space-y-3">
          {sortedRatings.map((rating) => (
            <ReviewCard
              key={rating.id}
              rating={rating}
              voted={voted.has(rating.id)}
              voting={votingId === rating.id}
              onUpvote={(id) => void handleUpvote(id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
