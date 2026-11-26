# Supabase setup

Do this once for the project. It takes about 15 minutes.

## 1. Create the project

1. Sign in at https://supabase.com.
2. Create a new project. Any region close to the Philippines works.
3. Wait for the database to finish provisioning.

## 2. Create the tables and rules

Open the SQL editor and run the files in this order:

1. `supabase/schema.sql`
2. `supabase/policies.sql`

Run them one at a time. If a file reports an error, fix the error before
running the next one.

## 3. Create the first admin

1. Go to Authentication, Users, and choose Add user.
2. Enter the admin email and a strong password. Confirm the email if the
   dashboard asks for it.
3. Go back to the SQL editor and link the user to the admins table:

   ```sql
   insert into public.admins (user_id, email)
   select id, email
   from auth.users
   where email = 'admin@example.com';
   ```

4. Repeat for the five group members.

## 4. Close public sign-ups

The site never shows a sign-up form, but the Supabase auth endpoint is still
open by default.

1. Go to Authentication, Sign In / Providers, Email.
2. Turn off "Allow new users to sign up".
3. Save.

Only users you create in the dashboard can sign in after this.

## 5. Fill in the client settings

Open Project Settings, API, and copy:

- Project URL
- anon public key, or the publishable key

Paste both into `assets/js/config.js`:

```js
export const SUPABASE_URL = 'https://your-project.supabase.co';
export const SUPABASE_ANON_KEY = 'your-key';
```

The anon key is meant to be public. Row level security is what keeps the data
safe. Never put the service role key in this file.

## 6. Test locally

```
python3 -m http.server 8080
```

Open http://localhost:8080 and run through the flow:

1. Add a professor.
2. Submit a rating on the professor page.
3. Sign in at `/admin/login.html`.
4. Publish the rating from the review queue.
5. Check that the rating appears on the professor page.
6. Upvote it and reload to confirm the second click is blocked.

## 7. Deploy

1. Push the repository to GitHub.
2. In Netlify, choose Add new site, Import an existing project.
3. Pick the repository.
4. Leave the build command empty. Set the publish directory to `.`.
5. Deploy.

`netlify.toml` already has the publish directory, so the defaults are fine.
Every push to `main` redeploys the site.

## Troubleshooting

- "new row violates row level security" on a rating: the insert must include
  `status: 'pending'`. See `assets/js/professor.js`.
- An admin sees an empty queue: check that the user exists in `public.admins`
  and that `select public.is_admin();` returns true while signed in.
- Search returns nothing: check that `schema.sql` ran to the end, including the
  `professor_summary` view.
- The page shows the setup notice: `assets/js/config.js` still has the
  placeholder values.
