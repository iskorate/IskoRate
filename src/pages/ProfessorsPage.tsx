import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';

import { EmptyState } from '../components/EmptyState';
import { ProfessorCard } from '../components/ProfessorCard';
import { Alert } from '../components/ui/alert';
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
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { api, errorMessage, isAbortError } from '../lib/api';
import { plural } from '../lib/format';
import { usePageMeta } from '../lib/usePageMeta';
import { CAMPUSES, COLLEGES } from '../../shared/constants';
import type { ProfessorSummary } from '../types';

const ALL = 'all';
const DEFAULT_SORT = 'name';

const sorts = [
  { value: 'name', label: 'Name (A–Z)' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'reviews', label: 'Most reviewed' },
];

export function ProfessorsPage() {
  usePageMeta('Professors | IskoRate');

  const [searchParams] = useSearchParams();
  const [term, setTerm] = useState(() => searchParams.get('q') ?? '');
  const [campus, setCampus] = useState(() => searchParams.get('campus') ?? '');
  const [college, setCollege] = useState(() => searchParams.get('college') ?? '');
  const [sort, setSort] = useState(() => searchParams.get('sort') ?? DEFAULT_SORT);
  const [refresh, setRefresh] = useState(0);
  const [rows, setRows] = useState<ProfessorSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setTerm(searchParams.get('q') ?? '');
    setCampus(searchParams.get('campus') ?? '');
    setCollege(searchParams.get('college') ?? '');
    setSort(searchParams.get('sort') ?? DEFAULT_SORT);
  }, [searchParams]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');

      const params = new URLSearchParams();
      if (term.trim()) params.set('q', term.trim());
      if (campus) params.set('campus', campus);
      if (college) params.set('college', college);
      if (sort !== DEFAULT_SORT) params.set('sort', sort);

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
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term, campus, college, sort, refresh]);

  function resetFilters() {
    setTerm('');
    setCampus('');
    setCollege('');
    setSort(DEFAULT_SORT);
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
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow text-gold">Directory</p>
          <h1 className="mt-3 text-4xl leading-tight">Professors</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Search by name, campus, or college, then sort the list by rating or number of reviews.
          </p>
        </div>
        <Button asChild className="self-start">
          <Link to="/add-professor">
            <Plus aria-hidden="true" />
            Add a professor
          </Link>
        </Button>
      </div>

      <form
        className="mt-7 space-y-3 rounded-lg border border-border bg-card p-4 sm:p-5"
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
        <div className="relative">
          <Label className="sr-only" htmlFor="professorQuery">
            Professor name
          </Label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            className="h-11 pl-10 text-base"
            id="professorQuery"
            type="search"
            placeholder="Type a professor name, even partial"
            autoComplete="off"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto]">
          <div className="space-y-1.5">
            <Label htmlFor="campusFilter">Campus</Label>
            <Select
              value={campus || ALL}
              onValueChange={(value) => setCampus(value === ALL ? '' : value)}
            >
              <SelectTrigger id="campusFilter" className="w-full">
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

          <div className="space-y-1.5">
            <Label htmlFor="collegeFilter">College or department</Label>
            <Select
              value={college || ALL}
              onValueChange={(value) => setCollege(value === ALL ? '' : value)}
            >
              <SelectTrigger id="collegeFilter" className="w-full">
                <SelectValue placeholder="All colleges and departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All colleges and departments</SelectItem>
                {COLLEGES.map((value) => (
                  <SelectItem key={value} value={value}>
                    {value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-end gap-2">
            <Button type="submit">Search</Button>
            <Button variant="outline" type="reset">
              Clear
            </Button>
          </div>
        </div>
      </form>

      <div id="results" className="mt-6 scroll-mt-24">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
            {summary}
          </p>

          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
              Sort by
            </span>
            <Tabs value={sort} onValueChange={setSort}>
              <TabsList aria-label="Sort professors" className="max-w-full">
                {sorts.map((option) => (
                  <TabsTrigger
                    key={option.value}
                    value={option.value}
                    className="px-2.5 text-[11px] sm:px-3 sm:text-xs"
                  >
                    {option.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        </div>

        <div className="space-y-3">
          {error ? (
            <Alert variant="destructive">Could not load professors. {error}</Alert>
          ) : null}

          {!loading && !error && rows.length === 0 ? (
            <EmptyState
              title="No professor matched that search."
              description="The list grows through students, so you can add this professor."
            >
              <Button asChild size="sm">
                <Link to={`/add-professor?name=${encodeURIComponent(term.trim())}`}>
                  Add a professor
                </Link>
              </Button>
            </EmptyState>
          ) : null}

          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((professor) => (
              <ProfessorCard key={professor.id} professor={professor} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
