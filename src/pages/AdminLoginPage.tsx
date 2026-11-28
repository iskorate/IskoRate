import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

import { Feedback } from '../components/Feedback';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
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
      <div className="mx-auto max-w-md px-4 py-16">
        <p className="text-muted-foreground">Checking your session...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-sm">
        <Link className="mb-8 flex items-center gap-2.5" to="/">
          <span className="flex size-9 items-center justify-center rounded-md border border-primary/60 bg-primary/15 text-gold">
            <GraduationCap className="size-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-xl leading-none tracking-tight">
            Isko<span className="text-gold">Rate</span>
          </span>
        </Link>

        <p className="eyebrow text-gold">Staff only</p>
        <h1 className="mt-3 text-3xl">Admin sign in</h1>
        <p className="mt-2 mb-6 text-sm text-muted-foreground">
          Only the project admins have accounts.
        </p>

        <Feedback feedback={feedback} className="mb-4" />

        <Card className="gap-0 py-6">
          <CardContent>
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="adminEmail">Email</Label>
                <Input
                  id="adminEmail"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="adminPassword">Password</Label>
                <Input
                  id="adminPassword"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              <Button className="w-full" type="submit" disabled={submitting}>
                {submitting ? 'Signing in...' : 'Sign in'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="mt-6 text-sm">
          <Link className="font-medium text-gold underline-offset-4 hover:underline" to="/">
            Back to the site
          </Link>
        </p>
      </div>
    </div>
  );
}
