-- IskoRate row level security
-- Run this after schema.sql.

alter table public.professors enable row level security;
alter table public.ratings enable row level security;
alter table public.upvotes enable row level security;
alter table public.admins enable row level security;

-- professors

drop policy if exists professors_select_public on public.professors;
create policy professors_select_public
  on public.professors
  for select
  to anon, authenticated
  using (true);

drop policy if exists professors_insert_public on public.professors;
create policy professors_insert_public
  on public.professors
  for insert
  to anon, authenticated
  with check (
    char_length(btrim(name)) between 2 and 120
    and char_length(btrim(campus)) between 2 and 120
    and char_length(btrim(college)) between 2 and 160
  );

drop policy if exists professors_delete_admin on public.professors;
create policy professors_delete_admin
  on public.professors
  for delete
  to authenticated
  using (public.is_admin());

-- ratings

drop policy if exists ratings_select_public on public.ratings;
create policy ratings_select_public
  on public.ratings
  for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists ratings_select_admin on public.ratings;
create policy ratings_select_admin
  on public.ratings
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists ratings_insert_public on public.ratings;
create policy ratings_insert_public
  on public.ratings
  for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and stars between 1 and 5
    and char_length(btrim(subject)) between 1 and 120
    and char_length(btrim(comment)) between 1 and 1500
  );

drop policy if exists ratings_update_admin on public.ratings;
create policy ratings_update_admin
  on public.ratings
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists ratings_delete_admin on public.ratings;
create policy ratings_delete_admin
  on public.ratings
  for delete
  to authenticated
  using (public.is_admin());

-- upvotes
-- Insert only. The count that the public sees lives on ratings and is
-- maintained by the trigger, so there is no select, update, or delete policy.

drop policy if exists upvotes_insert_public on public.upvotes;
create policy upvotes_insert_public
  on public.upvotes
  for insert
  to anon, authenticated
  with check (browser_id ~ '^[A-Za-z0-9-]{8,64}$');

-- admins
-- No policies on purpose. Only the SQL editor and the service role can read or
-- write this table. The is_admin() function checks membership for the app.
