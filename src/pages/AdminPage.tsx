import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Feedback } from '../components/Feedback';
import { StatusBadge } from '../components/StatusBadge';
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
      <div className="container py-5">
        <p className="text-secondary">Checking your session...</p>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger" role="alert">
          Could not start the admin panel. {authError}
        </div>
        <Link className="btn btn-brand btn-sm" to="/admin/login">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="admin-body">
      <nav className="navbar navbar-dark site-navbar">
        <div className="container">
          <span className="navbar-brand">IskoRate admin</span>
          <div className="d-flex align-items-center gap-3">
            <Link className="nav-link text-white-50 d-none d-sm-inline" to="/">
              View site
            </Link>
            <button className="btn btn-sm btn-outline-light" type="button" onClick={() => void handleSignOut()}>
              Sign out
            </button>
          </div>
        </div>
      </nav>

      <main className="container py-4">
        <section className="mb-5">
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
            <div>
              <h1 className="h4 mb-1">Review queue</h1>
              <p className="text-secondary small mb-0">{email}</p>
            </div>
            <div className="btn-group btn-group-sm" role="group" aria-label="Filter by status">
              {statusTabs.map((tab) => (
                <button
                  key={tab.value}
                  className={`btn btn-outline-secondary${status === tab.value ? ' active' : ''}`}
                  type="button"
                  onClick={() => {
                    setStatus(tab.value);
                    setQueueFeedback(null);
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <Feedback feedback={queueFeedback} />

          <div className="table-responsive">
            {queueLoading ? (
              <p className="text-secondary small mb-0">Loading posts...</p>
            ) : queue.length === 0 ? (
              <div className="empty-state">
                <p className="mb-0">Nothing here right now.</p>
              </div>
            ) : (
              <table className="table table-sm align-middle bg-white">
                <thead>
                  <tr>
                    <th scope="col">Professor</th>
                    <th scope="col">Rating</th>
                    <th scope="col">Subject and comment</th>
                    <th scope="col">Status</th>
                    <th scope="col">Date</th>
                    <th scope="col">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {queue.map((rating) => {
                    const busy = busyId === rating.id;

                    return (
                      <tr key={rating.id}>
                        <td>
                          <span className="fw-semibold">{rating.professor.name}</span>
                          <div className="small text-secondary">{rating.professor.campus}</div>
                          <div className="small text-secondary">{rating.professor.college}</div>
                        </td>
                        <td className="text-nowrap">{rating.stars} / 5</td>
                        <td>
                          <div className="small fw-semibold">{rating.subject}</div>
                          <div className="small comment-text">{rating.comment}</div>
                        </td>
                        <td>
                          <StatusBadge status={rating.status} />
                        </td>
                        <td className="small text-nowrap">{formatDate(rating.createdAt)}</td>
                        <td>
                          <div className="d-flex flex-wrap gap-1">
                            {rating.status !== 'published' ? (
                              <button
                                className="btn btn-sm btn-success"
                                type="button"
                                disabled={busy}
                                onClick={() => void handleQueueAction(rating, 'publish')}
                              >
                                Publish
                              </button>
                            ) : null}
                            {rating.status !== 'hidden' ? (
                              <button
                                className="btn btn-sm btn-outline-secondary"
                                type="button"
                                disabled={busy}
                                onClick={() => void handleQueueAction(rating, 'hide')}
                              >
                                Hide
                              </button>
                            ) : null}
                            <button
                              className="btn btn-sm btn-outline-danger"
                              type="button"
                              disabled={busy}
                              onClick={() => void handleQueueAction(rating, 'delete')}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </section>

        <section>
          <h2 className="h5 mb-1">Professors</h2>
          <p className="text-secondary small mb-3">
            Deleting a professor removes every rating attached to it.
          </p>
          <div className="mb-3">
            <label className="form-label visually-hidden" htmlFor="professorSearch">
              Filter professors
            </label>
            <input
              className="form-control"
              id="professorSearch"
              type="search"
              placeholder="Filter by name"
              autoComplete="off"
              value={professorFilter}
              onChange={(event) => setProfessorFilter(event.target.value)}
            />
          </div>

          <Feedback feedback={professorFeedback} />

          <div className="table-responsive">
            {visibleProfessors.length === 0 ? (
              <div className="empty-state">
                <p className="mb-0">No professor matched that filter.</p>
              </div>
            ) : (
              <table className="table table-sm align-middle bg-white">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Campus</th>
                    <th scope="col">College</th>
                    <th scope="col">Ratings</th>
                    <th scope="col">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProfessors.map((professor) => (
                    <tr key={professor.id}>
                      <td className="fw-semibold">{professor.name}</td>
                      <td className="small">{professor.campus}</td>
                      <td className="small">{professor.college}</td>
                      <td className="small">{Number(professor.ratingCount) || 0}</td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          type="button"
                          disabled={busyId === professor.id}
                          onClick={() => void handleDeleteProfessor(professor)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
