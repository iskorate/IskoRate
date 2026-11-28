import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, GraduationCap, Menu, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button } from './ui/button';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative py-1 text-sm font-medium transition-colors',
    isActive
      ? 'text-foreground after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-full after:bg-gold'
      : 'text-muted-foreground hover:text-foreground',
  );

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/professors', label: 'Professors' },
  { to: '/reviews', label: 'Review Feed' },
  { to: '/admin/login', label: 'Admin' },
];

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  return (
    <div className="flex min-h-dvh flex-col">
      <div className="border-b border-border bg-foreground text-background">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-center gap-1.5 px-4 py-2 text-center text-xs font-medium sm:flex-row sm:gap-3 sm:px-6">
          <span>Anonymous reviews from PUP students, checked by admins before publishing.</span>
          <Link
            className="inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline"
            to="/add-professor"
          >
            Add a professor
            <ArrowRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-md border border-primary/60 bg-primary/15 text-gold">
              <GraduationCap className="size-5" aria-hidden="true" />
            </span>
            <span className="font-serif text-xl leading-none tracking-tight">
              Isko<span className="text-gold">Rate</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
            {navItems.map((item) => (
              <NavLink key={item.to} className={navLinkClass} to={item.to} end={item.end}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Button asChild size="sm" className="hidden sm:inline-flex">
              <Link to="/professors">
                <PlusIcon />
                Write a review
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              type="button"
              aria-controls="mainNav"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X /> : <Menu />}
            </Button>
          </div>
        </div>

        {menuOpen ? (
          <nav
            id="mainNav"
            className="flex flex-col gap-1 border-t border-border px-4 py-3 md:hidden"
            aria-label="Main"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-md px-3 py-2 text-sm font-medium',
                    isActive ? 'bg-secondary text-foreground' : 'text-muted-foreground',
                  )
                }
                to={item.to}
                end={item.end}
              >
                {item.label}
              </NavLink>
            ))}
            <Button asChild size="sm" className="mt-1 self-start">
              <Link to="/professors">Write a review</Link>
            </Button>
          </nav>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-border bg-card/30">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-md border border-primary/60 bg-primary/15 text-gold">
                <GraduationCap className="size-5" aria-hidden="true" />
              </span>
              <span className="font-serif text-xl leading-none tracking-tight">
                Isko<span className="text-gold">Rate</span>
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              A rate-a-prof site for PUP students. Search a professor, read what other Iskos wrote,
              and add your own experience without creating an account.
            </p>
          </div>

          <div>
            <p className="eyebrow mb-3 text-gold">Students</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link className="transition-colors hover:text-foreground" to="/professors">
                  Professors
                </Link>
              </li>
              <li>
                <Link className="transition-colors hover:text-foreground" to="/reviews">
                  Review feed
                </Link>
              </li>
              <li>
                <Link className="transition-colors hover:text-foreground" to="/add-professor">
                  Add a professor
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="eyebrow mb-3 text-gold">Project</p>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link className="transition-colors hover:text-foreground" to="/admin/login">
                  Admin sign in
                </Link>
              </li>
              <li>Every post is reviewed</li>
              <li>No account needed</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border/70">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>IskoRate. A project for PUP students.</span>
            <span>Ratings are student opinions, not official university records.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg
      className="size-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
