import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpenCheck,
  MessagesSquare,
  Search,
  ShieldCheck,
} from 'lucide-react';

import { ProfessorCard } from '../components/ProfessorCard';
import { ReviewCard } from '../components/ReviewCard';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { api } from '../lib/api';
import { usePageMeta } from '../lib/usePageMeta';
import { CAMPUSES, COLLEGES } from '../../shared/constants';
import type { FeedRating, ProfessorSummary, SiteStats } from '../types';

const ALL = 'all';

type SectionState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; rows: T[] };

const quickCampuses = [
  { label: 'Main Campus', value: 'Main Campus (Sta. Mesa)' },
  { label: 'Bataan', value: 'Bataan Campus' },
  { label: 'Batangas', value: 'Batangas Campus' },
  { label: 'Quezon City', value: 'Quezon City Campus' },
];

const features = [
  {
    icon: BookOpenCheck,
    title: 'Read before you enroll',
    body: 'See how students describe the teaching, the workload, and the grading before you pick a section.',
  },
  {
    icon: ShieldCheck,
    title: 'Anonymous by design',
    body: 'No account, name, or email is collected. A random browser id only stops duplicate upvotes.',
  },
  {
    icon: MessagesSquare,
    title: 'Reviewed before publishing',
    body: 'Every submission waits in a moderation queue so personal attacks and spam never go live.',
  },
];

export function HomePage() {
  usePageMeta('IskoRate | Find a professor');

  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [campus, setCampus] = useState('');
  const [college, setCollege] = useState('');
  const [stats, setStats] = useState<SiteStats | null>(null);
  const [topProfessors, setTopProfessors] = useState<SectionState<ProfessorSummary>>({
    status: 'loading',
  });
  const [recentReviews, setRecentReviews] = useState<SectionState<FeedRating>>({
    status: 'loading',
  });

  function loadStats() {
    api<SiteStats>('/stats').then(setStats).catch(() => setStats(null));
  }

  function loadTopProfessors() {
    setTopProfessors({ status: 'loading' });
    api<ProfessorSummary[]>('/professors?sort=rating&limit=4')
      .then((rows) => setTopProfessors({ status: 'ready', rows }))
      .catch(() => setTopProfessors({ status: 'error' }));
  }

  function loadRecentReviews() {
    setRecentReviews({ status: 'loading' });
    api<FeedRating[]>('/reviews?sort=newest&limit=3')
      .then((rows) => setRecentReviews({ status: 'ready', rows }))
      .catch(() => setRecentReviews({ status: 'error' }));
  }

  useEffect(() => {
    loadStats();
    loadTopProfessors();
    loadRecentReviews();
  }, []);

  function openDirectory() {
    const params = new URLSearchParams();
    if (term.trim()) params.set('q', term.trim());
    if (campus) params.set('campus', campus);
    if (college) params.set('college', college);
    navigate(`/professors${params.size ? `?${params.toString()}` : ''}`);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    openDirectory();
  }

  return (
    <>
      <section className="-mx-4 -mt-8 border-b border-border sm:-mx-6 sm:-mt-10">
        <div className="relative overflow-hidden">
          <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />

          <div className="relative mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 sm:py-20">
            <p className="eyebrow text-gold">Find your professor</p>
            <h1 className="mx-auto mt-4 max-w-3xl text-4xl leading-[1.05] text-balance sm:text-6xl">
              Know your prof before you enroll.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Student-written ratings and comments from across PUP. No account needed to read, and
              none needed to post.
            </p>

            <form
              className="mx-auto mt-8 rounded-lg border-2 border-foreground/15 bg-card/95 p-2 text-left shadow-2xl backdrop-blur"
              noValidate
              onSubmit={handleSubmit}
              onReset={(event) => {
                event.preventDefault();
                setTerm('');
                setCampus('');
                setCollege('');
              }}
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1 rounded-md transition-shadow has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring">
                  <Label className="sr-only" htmlFor="searchInput">
                    Professor name
                  </Label>
                  <Search
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    className="h-12 border-0 bg-transparent pl-11 text-base shadow-none focus-visible:ring-0"
                    id="searchInput"
                    name="q"
                    type="search"
                    placeholder="Professor name, even partial"
                    autoComplete="off"
                    value={term}
                    onChange={(event) => setTerm(event.target.value)}
                  />
                </div>
                <Button className="h-12 px-7" size="lg" type="submit">
                  <Search aria-hidden="true" />
                  Search
                </Button>
              </div>

              <div className="mt-2 grid gap-2 border-t border-border/70 px-1 pt-2 sm:grid-cols-[1fr_1fr_auto]">
                <div>
                  <Label className="sr-only" htmlFor="campusFilter">
                    Campus
                  </Label>
                  <Select
                    value={campus || ALL}
                    onValueChange={(value) => setCampus(value === ALL ? '' : value)}
                  >
                    <SelectTrigger
                      id="campusFilter"
                      className="w-full border-border/60 bg-background/40"
                    >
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

                <div>
                  <Label className="sr-only" htmlFor="collegeFilter">
                    College or department
                  </Label>
                  <Select
                    value={college || ALL}
                    onValueChange={(value) => setCollege(value === ALL ? '' : value)}
                  >
                    <SelectTrigger
                      id="collegeFilter"
                      className="w-full border-border/60 bg-background/40"
                    >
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

                <Button variant="ghost" type="reset" className="sm:px-4">
                  Clear
                </Button>
              </div>
            </form>

            <p className="mt-4 text-xs text-muted-foreground">
              Search {stats ? `${stats.professors} ` : ''}professor profiles by name, campus, or
              college.
            </p>

            <div className="mt-7 flex flex-col items-center gap-3">
              <span className="text-xs font-semibold text-muted-foreground">Explore by campus</span>
              <div className="flex flex-wrap justify-center gap-2">
                {quickCampuses.map((item) => (
                  <Link
                    key={item.value}
                    to={`/professors?campus=${encodeURIComponent(item.value)}`}
                    className="rounded-full border-2 border-foreground/50 px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
              <Link
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold underline-offset-4 hover:underline"
                to="/professors"
              >
                Browse all professors
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
        {[
          { label: 'Professor profiles', value: stats ? stats.professors : '—' },
          { label: 'Published reviews', value: stats ? stats.publishedRatings : '—' },
          { label: 'Campuses covered', value: CAMPUSES.length },
          { label: 'Colleges listed', value: COLLEGES.length },
        ].map((item) => (
          <div key={item.label} className="bg-card px-4 py-6 text-center">
            <div className="font-serif text-3xl leading-none sm:text-4xl">{item.value}</div>
            <div className="mt-2 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
              {item.label}
            </div>
          </div>
        ))}
      </section>

      <section className="pt-12">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow text-gold">Top rated</p>
            <h2 className="mt-2 text-3xl">Professors students recommend</h2>
          </div>
          <Link
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold underline-offset-4 hover:underline"
            to="/professors?sort=rating"
          >
            View all professors
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {topProfessors.status === 'loading' ? (
          <SectionLoading message="Loading professors..." />
        ) : topProfessors.status === 'error' ? (
          <SectionError
            title="Could not load professors."
            onRetry={() => {
              loadTopProfessors();
              if (!stats) loadStats();
            }}
          />
        ) : topProfessors.rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card/40 px-6 py-10 text-center text-sm text-muted-foreground">
            No professors yet. Add the first one from the directory.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {topProfessors.rows.map((professor) => (
              <ProfessorCard key={professor.id} professor={professor} />
            ))}
          </div>
        )}
      </section>

      <section className="pt-14">
        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow text-gold">Latest</p>
            <h2 className="mt-2 text-3xl">Recent reviews</h2>
          </div>
          <Link
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold underline-offset-4 hover:underline"
            to="/reviews"
          >
            Open the review feed
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {recentReviews.status === 'loading' ? (
          <SectionLoading message="Loading reviews..." />
        ) : recentReviews.status === 'error' ? (
          <SectionError
            title="Could not load reviews."
            onRetry={() => {
              loadRecentReviews();
              if (!stats) loadStats();
            }}
          />
        ) : recentReviews.rows.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border bg-card/40 px-6 py-10 text-center text-sm text-muted-foreground">
            No published reviews yet.
          </div>
        ) : (
          <div className="space-y-3">
            {recentReviews.rows.map((rating) => (
              <ReviewCard key={rating.id} rating={rating} professor={rating.professor} showProfessor />
            ))}
          </div>
        )}
      </section>

      <section className="mt-16 grid gap-6 rounded-lg border border-border bg-card p-6 sm:p-8 md:grid-cols-[1.6fr_1fr] md:items-center">
        <div>
          <p className="eyebrow text-gold">For students</p>
          <h2 className="mt-2 text-3xl leading-tight">Took a class this term?</h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Help the next batch choose a section. Share how the subject was taught, how heavy the
            workload felt, and how grading worked. Every post is reviewed first.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 md:justify-end">
          <Button asChild>
            <Link to="/professors">Rate a professor</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/add-professor">Add a professor</Link>
          </Button>
        </div>
      </section>

      <section className="pt-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-gold">Why IskoRate</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">Built for real enrollment decisions</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            A single score will not tell you whether a section fits your term. These profiles are
            written to show the evidence behind the number.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="rounded-lg border border-border bg-card p-5 transition-colors hover:border-foreground/25"
              >
                <span className="flex size-9 items-center justify-center rounded-md border border-gold/30 bg-gold/10 text-gold">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-xl">{feature.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="pt-16">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow text-gold">Start here</p>
            <h2 className="mt-2 text-3xl">Browse by campus or college</h2>
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">
            Pick where you study, then narrow the directory to your program.
          </p>
        </div>

        <Tabs defaultValue="campuses" className="mt-6">
          <TabsList aria-label="Browse categories">
            <TabsTrigger value="campuses">Campuses</TabsTrigger>
            <TabsTrigger value="colleges">Colleges</TabsTrigger>
          </TabsList>

          <TabsContent value="campuses" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CAMPUSES.map((value) => (
              <Link
                key={value}
                to={`/professors?campus=${encodeURIComponent(value)}`}
                className="group flex items-center justify-between gap-4 rounded-lg border border-border bg-card px-4 py-4 transition-colors hover:border-foreground/35 hover:bg-accent/40"
              >
                <span className="text-sm font-medium">{value}</span>
                <ArrowRight
                  className="size-4 text-gold transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </TabsContent>

          <TabsContent value="colleges" className="mt-4 grid gap-3 sm:grid-cols-2">
            {COLLEGES.map((value) => (
              <Link
                key={value}
                to={`/professors?college=${encodeURIComponent(value)}`}
                className="group flex items-center justify-between gap-4 rounded-lg border border-border bg-card px-4 py-4 transition-colors hover:border-foreground/35 hover:bg-accent/40"
              >
                <span className="text-sm font-medium">{value}</span>
                <ArrowRight
                  className="size-4 shrink-0 text-gold transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </TabsContent>
        </Tabs>
      </section>
    </>
  );
}

function SectionLoading({ message }: { message: string }) {
  return (
    <p className="py-10 text-center text-sm text-muted-foreground" role="status">
      {message}
    </p>
  );
}

function SectionError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>Check your connection, then try again.</p>
        <Button className="mt-2" size="sm" variant="outline" type="button" onClick={onRetry}>
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  );
}
