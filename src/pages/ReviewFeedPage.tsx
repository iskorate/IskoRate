import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import { EmptyState } from '../components/EmptyState';
import { Feedback } from '../components/Feedback';
import { ReviewCard } from '../components/ReviewCard';
import { Alert } from '../components/ui/alert';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { api, errorMessage, isAbortError } from '../lib/api';
import { plural } from '../lib/format';
import { getBrowserId, getVotedIds, markVoted } from '../lib/storage';
import { usePageMeta } from '../lib/usePageMeta';
import { CAMPUSES } from '../../shared/constants';
import type { FeedRating, FeedbackState } from '../types';

const ALL = 'all';
type SortMode = 'newest' | 'upvoted' | 'highest' | 'lowest';

const sortTabs: { value: SortMode; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'upvoted', label: 'Most helpful' },
  { value: 'highest', label: 'Highest rated' },
  { value: 'lowest', label: 'Lowest rated' },
];

export function ReviewFeedPage() {
  usePageMeta('Review feed | IskoRate');

  const [searchParams] = useSearchParams();
  const [sort, setSort] = useState<SortMode>(() => {
    const value = searchParams.get('sort');
    return sortTabs.some((tab) => tab.value === value) ? (value as SortMode) : 'newest';
  });
  const [campus, setCampus] = useState(() => searchParams.get('campus') ?? '');
  const [rows, setRows] = useState<FeedRating[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [voted, setVoted] = useState<Set<string>>(() => new Set(getVotedIds()));
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    setVoted(new Set(getVotedIds()));
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const params = new URLSearchParams({ sort });
    if (campus) params.set('campus', campus);

    api<FeedRating[]>(`/reviews?${params.toString()}`, { signal: controller.signal })
      .then((data) => {
        setRows(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (isAbortError(err)) return;
        setError(errorMessage(err));
        setRows([]);
        setLoading(false);
      });

    return () => controller.abort();
  }, [sort, campus]);

  async function handleUpvote(ratingId: string) {
    if (voted.has(ratingId) || votingId) return;

    setVotingId(ratingId);
    setFeedback(null);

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
      setRows((current) =>
        current.map((rating) =>
          rating.id === ratingId ? { ...rating, upvoteCount: data.upvoteCount } : rating,
        ),
      );
    } catch (err) {
      setFeedback({
        type: 'danger',
        message: `The upvote did not go through. ${errorMessage(err)}`,
      });
    } finally {
      setVotingId(null);
    }
  }

  return (
    <div>
      <div className="max-w-2xl">
        <p className="eyebrow text-gold">Community</p>
        <h1 className="mt-3 text-4xl leading-tight">Review feed</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Every published review across the directory, newest first by default. Sort by rating,
          helpfulness, or filter to a campus to see what students are saying there.
        </p>
      </div>

      <div className="mt-7 flex flex-col gap-3 rounded-lg border border-border bg-card p-4 lg:flex-row lg:items-end lg:justify-between">
        <Tabs value={sort} onValueChange={(value) => setSort(value as SortMode)}>
          <TabsList
            className="grid h-auto w-full grid-cols-2 rounded-2xl sm:inline-flex sm:h-10 sm:rounded-full lg:w-fit"
            aria-label="Sort reviews"
          >
            {sortTabs.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="h-10 px-3 text-xs sm:h-full sm:text-sm"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="w-full space-y-1.5 lg:w-64">
          <Label htmlFor="feedCampus">Campus</Label>
          <Select
            value={campus || ALL}
            onValueChange={(value) => setCampus(value === ALL ? '' : value)}
          >
            <SelectTrigger id="feedCampus" className="w-full">
              <SelectValue placeholder="All campuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All campuses</SelectItem>
              {CAMPUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-6">
        <p className="mb-4 text-sm text-muted-foreground" role="status" aria-live="polite">
          {loading
            ? 'Loading reviews...'
            : error
              ? ''
              : `${rows.length} published ${plural(rows.length, 'review', 'reviews')}`}
        </p>

        <Feedback feedback={feedback} className="mb-3" />

        {error ? (
          <Alert variant="destructive">Could not load reviews. {error}</Alert>
        ) : null}

        {!loading && !error && rows.length === 0 ? (
          <EmptyState
            title="No published reviews here yet."
            description="Pick another campus, or add a professor and be the first to review them."
          />
        ) : null}

        <div className="space-y-3">
          {rows.map((rating) => (
            <ReviewCard
              key={rating.id}
              rating={rating}
              professor={rating.professor}
              showProfessor
              voted={voted.has(rating.id)}
              voting={votingId === rating.id}
              onUpvote={(id) => void handleUpvote(id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
