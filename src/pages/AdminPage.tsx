import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, LogOut } from 'lucide-react';

import { EmptyState } from '../components/EmptyState';
import { Feedback } from '../components/Feedback';
import { StatusBadge } from '../components/StatusBadge';
import { Alert } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ApiError, api, errorMessage, isAbortError } from '../lib/api';
import { formatDate } from '../lib/format';
import { usePageMeta } from '../lib/usePageMeta';
import type { AdminMe, AdminRating, FeedbackState, ProfessorSummary } from '../types';
import type { RatingStatus } from '../../shared/constants';

type StatusFilter = RatingStatus | 'all';

const statusTabs: { value: StatusFilter; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'published', label: 'Published' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'all', label: 'All' },
];

export function AdminPage() {
  usePageMeta('Admin panel | IskoRate', { noindex: true });

  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [authState, setAuthState] = useState<'checking' | 'ok'>('checking');
  const [authError, setAuthError] = useState('');

  const [status, setStatus] = useState<StatusFilter>('pending');
  const [queue, setQueue] = useState<AdminRating[]>([]);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueFeedback, setQueueFeedback] = useState<FeedbackState>(null);
  const [queueRefresh, setQueueRefresh] = useState(0);

  const [professors, setProfessors] = useState<ProfessorSummary[]>([]);
  const [professorFilter, setProfessorFilter] = useState('');
  const [professorFeedback, setProfessorFeedback] = useState<FeedbackState>(null);
  const [professorRefresh, setProfessorRefresh] = useState(0);

  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    api<AdminMe>('/auth/me', { signal: controller.signal })
      .then((me) => {
        setEmail(me.email);
        setAuthState('ok');
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        if (error instanceof ApiError && error.status === 401) {
          navigate('/admin/login', { replace: true });
          return;
        }
        setAuthError(errorMessage(error));
        setAuthState('ok');
      });

    return () => controller.abort();
  }, [navigate]);

  useEffect(() => {
    if (authState !== 'ok' || authError) return;

    const controller = new AbortController();
    setQueueLoading(true);

    api<AdminRating[]>(`/admin/ratings?status=${status}`, { signal: controller.signal })
      .then((data) => {
        setQueue(data);
        setQueueLoading(false);
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setQueue([]);
        setQueueLoading(false);
        setQueueFeedback({ type: 'danger', message: `Could not load posts. ${errorMessage(error)}` });
      });

    return () => controller.abort();
  }, [authState, authError, status, queueRefresh]);

  useEffect(() => {
    if (authState !== 'ok' || authError) return;

    const controller = new AbortController();

    api<ProfessorSummary[]>('/admin/professors', { signal: controller.signal })
      .then((data) => {
        setProfessors(data);
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setProfessors([]);
        setProfessorFeedback({
          type: 'danger',
          message: `Could not load professors. ${errorMessage(error)}`,
        });
      });

    return () => controller.abort();
  }, [authState, authError, professorRefresh]);

  const visibleProfessors = useMemo(() => {
    const term = professorFilter.trim().toLowerCase();
    if (!term) return professors;
    return professors.filter((professor) => professor.name.toLowerCase().includes(term));
  }, [professors, professorFilter]);

  async function handleSignOut() {
    try {
      await api('/auth/logout', { method: 'POST' });
    } finally {
      navigate('/admin/login', { replace: true });
    }
  }

  async function handleQueueAction(rating: AdminRating, action: 'publish' | 'hide' | 'delete') {
    if (
      action === 'delete' &&
      !window.confirm('Delete this post for good? This cannot be undone.')
    ) {
      return;
    }

    setBusyId(rating.id);
    setQueueFeedback(null);

    try {
      if (action === 'delete') {
        await api(`/admin/ratings/${encodeURIComponent(rating.id)}`, { method: 'DELETE' });
      } else {
        await api(`/admin/ratings/${encodeURIComponent(rating.id)}`, {
          method: 'PATCH',
          body: { status: action === 'publish' ? 'published' : 'hidden' },
        });
      }
      setQueueFeedback({ type: 'success', message: 'Saved.' });
      setQueueRefresh((value) => value + 1);
    } catch (error) {
      setQueueFeedback({ type: 'danger', message: `The change was not saved. ${errorMessage(error)}` });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteProfessor(professor: ProfessorSummary) {
    if (!window.confirm(`Delete ${professor.name} and every rating attached to this entry?`)) {
      return;
    }

    setBusyId(professor.id);
    setProfessorFeedback(null);

    try {
      await api(`/admin/professors/${encodeURIComponent(professor.id)}`, { method: 'DELETE' });
      setProfessorFeedback({ type: 'success', message: 'Professor deleted.' });
      setProfessorRefresh((value) => value + 1);
      setQueueRefresh((value) => value + 1);
    } catch (error) {
      setProfessorFeedback({
        type: 'danger',
        message: `The professor was not deleted. ${errorMessage(error)}`,
      });
    } finally {
      setBusyId(null);
    }
  }

  if (authState === 'checking') {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-muted-foreground">Checking your session...</p>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Alert variant="destructive">Could not start the admin panel. {authError}</Alert>
        <Button asChild size="sm" variant="outline" className="mt-3">
          <Link to="/admin/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link className="flex items-center gap-2.5" to="/">
            <span className="flex size-9 items-center justify-center rounded-md border border-primary/60 bg-primary/15 text-gold">
              <GraduationCap className="size-5" aria-hidden="true" />
            </span>
            <span className="font-serif text-xl leading-none tracking-tight">
              Isko<span className="text-gold">Rate</span>
            </span>
            <span className="hidden text-sm text-muted-foreground sm:inline">/ admin</span>
          </Link>
          <div className="ml-auto flex items-center gap-3">
            <Link
              className="hidden text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline"
              to="/"
            >
              View site
            </Link>
            <Button variant="outline" size="sm" type="button" onClick={() => void handleSignOut()}>
              <LogOut aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <section className="mb-12">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow text-gold">Moderation</p>
              <h1 className="mt-2 text-3xl">Review queue</h1>
              <p className="mt-1 text-sm text-muted-foreground">{email}</p>
            </div>
            <Tabs
              value={status}
              onValueChange={(value) => {
                setStatus(value as StatusFilter);
                setQueueFeedback(null);
              }}
            >
              <TabsList className="w-full sm:w-fit" aria-label="Filter by status">
                {statusTabs.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value}>
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          <Feedback feedback={queueFeedback} className="mb-3" />

          {queueLoading ? (
            <p className="text-sm text-muted-foreground">Loading posts...</p>
          ) : queue.length === 0 ? (
            <EmptyState title="Nothing here right now." />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Professor</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Subject and comment</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {queue.map((rating) => {
                    const busy = busyId === rating.id;

                    return (
                      <TableRow key={rating.id}>
                        <TableCell className="whitespace-normal">
                          <span className="font-medium">{rating.professor.name}</span>
                          <div className="text-xs text-muted-foreground">
                            {rating.professor.campus}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {rating.professor.college}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                          {rating.stars} / 5
                        </TableCell>
                        <TableCell className="max-w-md min-w-56 whitespace-normal">
                          <div className="text-sm font-medium">{rating.subject}</div>
                          <div className="text-sm text-muted-foreground whitespace-pre-line">
                            {rating.comment}
                          </div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={rating.status} />
                        </TableCell>
                        <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                          {formatDate(rating.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1.5">
                            {rating.status !== 'published' ? (
                              <Button
                                size="sm"
                                type="button"
                                disabled={busy}
                                onClick={() => void handleQueueAction(rating, 'publish')}
                              >
                                Publish
                              </Button>
                            ) : null}
                            {rating.status !== 'hidden' ? (
                              <Button
                                size="sm"
                                variant="outline"
                                type="button"
                                disabled={busy}
                                onClick={() => void handleQueueAction(rating, 'hide')}
                              >
                                Hide
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              variant="outline"
                              type="button"
                              disabled={busy}
                              className="border-destructive/40 text-destructive hover:border-destructive hover:bg-destructive hover:text-destructive-foreground"
                              onClick={() => void handleQueueAction(rating, 'delete')}
                            >
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </section>

        <section>
          <p className="eyebrow text-gold">Directory</p>
          <h2 className="mt-2 text-2xl">Professors</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Deleting a professor removes every rating attached to it.
          </p>
          <div className="mb-3 max-w-sm space-y-2">
            <Label className="sr-only" htmlFor="professorSearch">
              Filter professors
            </Label>
            <Input
              id="professorSearch"
              type="search"
              placeholder="Filter by name"
              autoComplete="off"
              value={professorFilter}
              onChange={(event) => setProfessorFilter(event.target.value)}
            />
          </div>

          <Feedback feedback={professorFeedback} className="mb-3" />

          {visibleProfessors.length === 0 ? (
            <EmptyState title="No professor matched that filter." />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Campus</TableHead>
                    <TableHead>College</TableHead>
                    <TableHead>Ratings</TableHead>
                    <TableHead>
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleProfessors.map((professor) => (
                    <TableRow key={professor.id}>
                      <TableCell className="font-medium">{professor.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {professor.campus}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {professor.college}
                      </TableCell>
                      <TableCell className="text-sm tabular-nums">
                        {Number(professor.ratingCount) || 0}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          type="button"
                          disabled={busyId === professor.id}
                          className="border-destructive/40 text-destructive hover:border-destructive hover:bg-destructive hover:text-destructive-foreground"
                          onClick={() => void handleDeleteProfessor(professor)}
                        >
                          Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
