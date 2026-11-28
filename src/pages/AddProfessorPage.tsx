import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Feedback } from '../components/Feedback';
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
    <div className="row justify-content-center">
      <div className="col-lg-7">
        <h1 className="h3 mb-2">Add a professor</h1>
        <p className="text-secondary mb-4">
          IskoRate has no preloaded list. If a professor is not on the site yet, add them here. The
          name is saved exactly as you type it and is not merged with other entries.
        </p>

        <Feedback feedback={feedback} />

        <form className="card card-body shadow-sm" noValidate onSubmit={handleSubmit}>
          <div className="mb-3">
            <label className="form-label" htmlFor="profName">
              Professor name
            </label>
            <input
              className="form-control"
              id="profName"
              name="name"
              type="text"
              maxLength={120}
              autoComplete="off"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <div className="form-text">
              Use the name as students know it, for example &quot;Marianne S.&quot; or &quot;Engr.
              Marianne S.&quot;
            </div>
          </div>
          <div className="mb-3">
            <label className="form-label" htmlFor="profCampus">
              Campus
            </label>
            <select
              className="form-select"
              id="profCampus"
              name="campus"
              required
              value={campus}
              onChange={(event) => setCampus(event.target.value)}
            >
              <option value="">Choose a campus</option>
              {CAMPUSES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div className="mb-4">
            <label className="form-label" htmlFor="profCollege">
              College or department
            </label>
            <select
              className="form-select"
              id="profCollege"
              name="college"
              required
              value={college}
              onChange={(event) => setCollege(event.target.value)}
            >
              <option value="">Choose a college or department</option>
              {COLLEGES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div className="d-flex gap-2">
            <button className="btn btn-brand" type="submit" disabled={submitting}>
              {submitting ? 'Adding...' : 'Add professor'}
            </button>
            <Link className="btn btn-outline-secondary" to="/">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
