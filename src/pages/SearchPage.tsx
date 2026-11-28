import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProfessorCard } from '../components/ProfessorCard';
import { api, errorMessage, isAbortError } from '../lib/api';
import { plural } from '../lib/format';
import { usePageMeta } from '../lib/usePageMeta';
import { CAMPUSES, COLLEGES } from '../../shared/constants';
import type { ProfessorSummary } from '../types';

export function SearchPage() {
  usePageMeta('IskoRate | Find a professor');

  const [term, setTerm] = useState('');
  const [campus, setCampus] = useState('');
  const [college, setCollege] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [rows, setRows] = useState<ProfessorSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (term.trim()) params.set('q', term.trim());
      if (campus) params.set('campus', campus);
      if (college) params.set('college', college);

      api<ProfessorSummary[]>(`/professors?${params.toString()}`, { signal: controller.signal })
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
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term, campus, college, refresh]);

  function resetFilters() {
    setTerm('');
    setCampus('');
    setCollege('');
    setRefresh((value) => value + 1);
  }

  let summary = '';
  if (loading) {
    summary = 'Loading professors...';
  } else if (error) {
    summary = '';
  } else if (rows.length === 0) {
    summary = 'No professor matched that search.';
  } else {
    summary = `${rows.length} ${plural(rows.length, 'professor', 'professors')} found`;
  }

  return (
    <div className="row justify-content-center">
      <div className="col-lg-8">
        <h1 className="h3 mb-2">Find a professor</h1>
        <p className="text-secondary mb-4">
          Ratings and comments from PUP students, across all campuses. No account needed.
        </p>

        <form
          className="card card-body shadow-sm mb-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setRefresh((value) => value + 1);
          }}
          onReset={(event) => {
            event.preventDefault();
            resetFilters();
          }}
        >
          <div className="mb-3">
            <label className="form-label" htmlFor="searchInput">
              Professor name
            </label>
            <input
              className="form-control form-control-lg"
              id="searchInput"
              name="q"
              type="search"
              placeholder="Type a name, even partial"
              autoComplete="off"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </div>
          <div className="row g-3">
            <div className="col-sm-6">
              <label className="form-label" htmlFor="campusFilter">
                Campus
              </label>
              <select
                className="form-select"
                id="campusFilter"
                name="campus"
                value={campus}
                onChange={(event) => setCampus(event.target.value)}
              >
                <option value="">All campuses</option>
                {CAMPUSES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-sm-6">
              <label className="form-label" htmlFor="collegeFilter">
                College or department
              </label>
              <select
                className="form-select"
                id="collegeFilter"
                name="college"
                value={college}
                onChange={(event) => setCollege(event.target.value)}
              >
                <option value="">All colleges and departments</option>
                {COLLEGES.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="d-flex gap-2 mt-4">
            <button className="btn btn-brand" type="submit">
              <i className="bi bi-search me-1" aria-hidden="true" /> Search
            </button>
            <button className="btn btn-outline-secondary" type="reset">
              Clear
            </button>
          </div>
        </form>

        <p className="text-secondary small mb-2" role="status" aria-live="polite">
          {summary}
        </p>

        <div className="vstack gap-2">
          {error ? (
            <div className="alert alert-danger mb-0" role="alert">
              Could not load professors. {error}
            </div>
          ) : null}

          {!loading && !error && rows.length === 0 ? (
            <div className="empty-state">
              <p className="mb-1">No professor matched that search.</p>
              <p className="small text-secondary mb-3">
                The list grows through students, so you can add this professor.
              </p>
              <Link
                className="btn btn-brand btn-sm"
                to={`/add-professor?name=${encodeURIComponent(term.trim())}`}
              >
                Add a professor
              </Link>
            </div>
          ) : null}

          {rows.map((professor) => (
            <ProfessorCard key={professor.id} professor={professor} />
          ))}
        </div>
      </div>
    </div>
  );
}
