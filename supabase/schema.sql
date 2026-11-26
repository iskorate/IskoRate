-- IskoRate schema
-- Run this once in the Supabase SQL editor before policies.sql.

create extension if not exists pg_trgm;

create table if not exists public.professors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 120),
  campus text not null check (char_length(btrim(campus)) between 2 and 120),
  college text not null check (char_length(btrim(college)) between 2 and 160),
  created_at timestamptz not null default now()
);

create index if not exists professors_name_trgm_idx
  on public.professors using gin (name gin_trgm_ops);

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  professor_id uuid not null references public.professors (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  subject text not null check (char_length(btrim(subject)) between 1 and 120),
  comment text not null check (char_length(btrim(comment)) between 1 and 1500),
  status text not null default 'pending'
    check (status in ('pending', 'published', 'hidden')),
  upvote_count integer not null default 0 check (upvote_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists ratings_professor_idx
  on public.ratings (professor_id, status, created_at desc);

create table if not exists public.upvotes (
  id uuid primary key default gen_random_uuid(),
  rating_id uuid not null references public.ratings (id) on delete cascade,
  browser_id text not null check (browser_id ~ '^[A-Za-z0-9-]{8,64}$'),
  created_at timestamptz not null default now(),
  unique (rating_id, browser_id)
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

create or replace view public.professor_summary
with (security_invoker = on) as
select
  p.id,
  p.name,
  p.campus,
  p.college,
  p.created_at,
  coalesce(round(avg(r.stars), 1), 0) as average_rating,
  count(r.id)::integer as rating_count
from public.professors p
left join public.ratings r
  on r.professor_id = p.id
  and r.status = 'published'
group by p.id;

grant select on public.professor_summary to anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select, insert on public.professors to anon, authenticated;
grant delete on public.professors to authenticated;
grant select, insert on public.ratings to anon, authenticated;
grant update, delete on public.ratings to authenticated;
grant insert on public.upvotes to anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins
    where user_id = auth.uid()
  );
$$;

create or replace function public.bump_upvote_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.ratings
    set upvote_count = upvote_count + 1
    where id = new.rating_id;
  return new;
end;
$$;

drop trigger if exists upvotes_bump_count on public.upvotes;
create trigger upvotes_bump_count
  after insert on public.upvotes
  for each row
  execute function public.bump_upvote_count();

grant execute on function public.is_admin() to anon, authenticated;
