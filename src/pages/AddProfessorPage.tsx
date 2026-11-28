import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { Feedback } from '../components/Feedback';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { api, errorMessage } from '../lib/api';
import { usePageMeta } from '../lib/usePageMeta';
import { CAMPUSES, COLLEGES } from '../../shared/constants';
import type { FeedbackState } from '../types';

export function AddProfessorPage() {
  usePageMeta('Add a professor | IskoRate');

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [name, setName] = useState(() => searchParams.get('name') ?? '');
  const [campus, setCampus] = useState('');
  const [college, setCollege] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      setFeedback({ type: 'danger', message: 'Enter the professor name, at least 2 characters.' });
      return;
    }
    if (!campus) {
      setFeedback({ type: 'danger', message: 'Choose a campus.' });
      return;
    }
    if (!college) {
      setFeedback({ type: 'danger', message: 'Choose a college or department.' });
      return;
    }

    setSubmitting(true);

    try {
      const data = await api<{ id: string }>('/professors', {
        method: 'POST',
        body: { name: trimmedName, campus, college },
      });
      navigate(`/professor/${encodeURIComponent(data.id)}`);
    } catch (error) {
      setFeedback({
        type: 'danger',
        message: `The professor was not saved. ${errorMessage(error)}`,
      });
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-7">
        <p className="eyebrow text-gold">Directory</p>
        <h1 className="mt-3 text-4xl leading-tight">Add a professor</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          IskoRate has no preloaded list. If a professor is not on the site yet, add them here. The
          name is saved exactly as you type it and is not merged with other entries.
        </p>
      </div>

      <Feedback feedback={feedback} className="mb-5" />

      <form
        className="space-y-5 rounded-lg border border-border bg-card p-6"
        noValidate
        onSubmit={handleSubmit}
      >
        <div className="space-y-2">
          <Label htmlFor="profName">Professor name</Label>
          <Input
            id="profName"
            name="name"
            type="text"
            maxLength={120}
            autoComplete="off"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Use the name as students know it, for example &quot;Marianne S.&quot; or &quot;Engr.
            Marianne S.&quot;
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="profCampus">Campus</Label>
          <Select value={campus} onValueChange={setCampus}>
            <SelectTrigger id="profCampus" className="w-full">
              <SelectValue placeholder="Choose a campus" />
            </SelectTrigger>
            <SelectContent>
              {CAMPUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="profCollege">College or department</Label>
          <Select value={college} onValueChange={setCollege}>
            <SelectTrigger id="profCollege" className="w-full">
              <SelectValue placeholder="Choose a college or department" />
            </SelectTrigger>
            <SelectContent>
              {COLLEGES.map((value) => (
                <SelectItem key={value} value={value}>
                  {value}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add professor'}
          </Button>
          <Button asChild variant="outline">
            <Link to="/">Cancel</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}
