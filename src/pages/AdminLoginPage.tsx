import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Feedback } from '../components/Feedback';
import { ApiError, api, errorMessage, isAbortError } from '../lib/api';
import { usePageMeta } from '../lib/usePageMeta';
import type { AdminMe, FeedbackState } from '../types';

export function AdminLoginPage() {
  usePageMeta('Admin sign in | IskoRate', { noindex: true });

  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    api<AdminMe>('/auth/me', { signal: controller.signal })
      .then(() => navigate('/admin', { replace: true }))
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        setChecking(false);
      });

    return () => controller.abort();
  }, [navigate]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!email.trim() || !password) {
      setFeedback({ type: 'danger', message: 'Enter your email and password.' });
      return;
    }

    setSubmitting(true);

    try {
      await api<AdminMe>('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      });
      navigate('/admin', { replace: true });
    } catch (error) {
      setFeedback({
        type: 'danger',
        message:
          error instanceof ApiError && error.status === 401
            ? 'Sign in failed. Check the email and password.'
            : errorMessage(error),
      });
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <div className="container py-5">
        <p className="text-secondary">Checking your session...</p>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-sm-9 col-md-6 col-lg-5">
          <Link className="d-inline-block mb-4 text-decoration-none" to="/">
            <span className="navbar-brand-text">IskoRate</span>
          </Link>
          <h1 className="h4 mb-2">Admin sign in</h1>
          <p className="text-secondary small mb-4">Only the project admins have accounts.</p>

          <Feedback feedback={feedback} />

          <form className="card card-body shadow-sm" noValidate onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="adminEmail">
                Email
              </label>
              <input
                className="form-control"
                id="adminEmail"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="mb-4">
              <label className="form-label" htmlFor="adminPassword">
                Password
              </label>
              <input
                className="form-control"
                id="adminPassword"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
            <button className="btn btn-brand" type="submit" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="small mt-4 mb-0">
            <Link to="/">Back to the site</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
