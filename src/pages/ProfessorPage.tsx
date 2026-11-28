import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Feedback } from '../components/Feedback';
import { StarRatingInput } from '../components/StarRatingInput';
import { api, errorMessage, isAbortError, ApiError } from '../lib/api';
import { formatDate, plural } from '../lib/format';
import { getBrowserId, getVotedIds, markVoted } from '../lib/storage';
import type { FeedbackState, ProfessorSummary, PublishedRating } from '../types';

type PageError = {
  title: string;
  detail: string;
};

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
      setCommentFeedback({ type: 'danger', message: `The upvote did not go through. ${errorMessage(error)}` });
    } finally {
      setVotingId(null);
    }
  }

  if (loading) {
    return (
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <p className="text-secondary">Loading professor...</p>
        </div>
      </div>
    );
  }

  if (pageError || !professor) {
    return (
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="alert alert-warning" role="alert">
            <p className="mb-1 fw-semibold">{pageError?.title ?? 'That professor is not available.'}</p>
            <p className="mb-2 small">{pageError?.detail ?? 'Go back to the search page and try again.'}</p>
            <Link className="btn btn-sm btn-brand" to="/">
              Back to search
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const count = Number(professor.ratingCount) || 0;
  const average = Number(professor.averageRating) || 0;

  return (
    <div className="row justify-content-center">
      <div className="col-lg-8">
        <section className="card card-body shadow-sm mb-4">
          <div className="d-flex flex-column flex-sm-row justify-content-between gap-3">
            <div>
              <h1 className="h3 mb-1">{professor.name}</h1>
              <p className="text-secondary mb-0">
                {professor.campus} | {professor.college}
              </p>
            </div>
            <div className="text-sm-end">
              <div className="rating-value">{count > 0 ? `${average.toFixed(1)} / 5` : 'No rating yet'}</div>
              <p className="text-secondary small mb-0">
                {count > 0
                  ? `${count} ${plural(count, 'rating', 'ratings')}`
                  : 'Be the first to rate'}
              </p>
            </div>
          </div>
        </section>

        <section className="card card-body shadow-sm mb-4">
          <h2 className="h5 mb-1">Rate this professor</h2>
          <p className="text-secondary small mb-3">
            Your post goes to the admin review queue first. No name or email is collected.
          </p>
          <Feedback feedback={ratingFeedback} />
          <form noValidate onSubmit={handleRatingSubmit}>
            <fieldset className="mb-3">
              <legend className="form-label fs-6">Stars</legend>
              <StarRatingInput value={stars} onChange={setStars} />
            </fieldset>
            <div className="mb-3">
              <label className="form-label" htmlFor="ratingSubject">
                Subject taken
              </label>
              <input
                className="form-control"
                id="ratingSubject"
                name="subject"
                type="text"
                maxLength={120}
                required
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              />
            </div>
            <div className="mb-3">
              <label className="form-label" htmlFor="ratingComment">
                Comment
              </label>
              <textarea
                className="form-control"
                id="ratingComment"
                name="comment"
                rows={4}
                maxLength={1500}
                required
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
              <div className="form-text">
                Talk about teaching, grading, and workload. Personal attacks are rejected.
              </div>
            </div>
            <button className="btn btn-brand" type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit for review'}
            </button>
          </form>
        </section>

        <section>
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
            <h2 className="h5 mb-0">Student comments</h2>
            <div className="btn-group btn-group-sm" role="group" aria-label="Sort comments">
              <button
                className={`btn btn-outline-secondary${sortMode === 'newest' ? ' active' : ''}`}
                type="button"
                onClick={() => setSortMode('newest')}
              >
                Newest
              </button>
              <button
                className={`btn btn-outline-secondary${sortMode === 'upvoted' ? ' active' : ''}`}
                type="button"
                onClick={() => setSortMode('upvoted')}
              >
                Most upvoted
              </button>
            </div>
          </div>

          <p className="text-secondary small">
            {commentsLoading
              ? 'Loading comments...'
              : `${sortedRatings.length} published ${plural(sortedRatings.length, 'comment', 'comments')}`}
          </p>
          <Feedback feedback={commentFeedback} />

          {!commentsLoading && sortedRatings.length === 0 ? (
            <div className="empty-state">
              <p className="mb-1">No published comments yet.</p>
              <p className="small text-secondary mb-0">
                Ratings appear here after an admin reviews them.
              </p>
            </div>
          ) : null}

          <div className="vstack gap-3">
            {sortedRatings.map((rating) => {
              const hasVotedAlready = voted.has(rating.id);
              const isVoting = votingId === rating.id;

              return (
                <article className="card" key={rating.id}>
                  <div className="card-body">
                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                      <div className="d-flex align-items-center gap-2">
                        <span className="badge text-bg-light border">{rating.stars} / 5</span>
                        <span className="small text-secondary">{rating.subject}</span>
                      </div>
                      <span className="small comment-meta">{formatDate(rating.createdAt)}</span>
                    </div>
                    <p className="comment-text mb-3">{rating.comment}</p>
                    <button
                      className="btn btn-sm btn-outline-secondary upvote-btn"
                      type="button"
                      disabled={hasVotedAlready || isVoting}
                      onClick={() => void handleUpvote(rating.id)}
                    >
                      <i className="bi bi-hand-thumbs-up" aria-hidden="true" /> Helpful (
                      {rating.upvoteCount})
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
