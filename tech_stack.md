# Tech stack

Everything here is free to use and runs without a build step.

## Layers

| Layer | Choice | Notes |
| --- | --- | --- |
| Frontend | HTML, CSS, and JavaScript | No framework and no bundler. Each page loads the modules it needs. |
| UI | Bootstrap 5.3.3 with Bootstrap Icons 1.11.3 | Loaded from jsDelivr. Colors and a few components live in `assets/css/styles.css`. |
| Backend | Supabase | Provides the REST API, row level security, and admin authentication. |
| Database | PostgreSQL 15 on Supabase | Four tables, one view, and two helper functions. |
| Hosting | Netlify | Static deploy from `main`. `netlify.toml` sets the publish directory to the repository root. |
| Project tools | GitHub, Jira, Figma | Code, sprints, wireframes. |

## Versions

- Bootstrap 5.3.3, CSS and JS bundle, CDN
- Bootstrap Icons 1.11.3, CDN
- supabase-js 2.x, ES module from jsDelivr

Pin a newer version only after checking it locally.

## Repository layout

```
.
├── index.html                Search and filters
├── professor.html            Profile, ratings, upvotes
├── add-professor.html        Add professor form
├── admin/
│   ├── login.html            Admin sign in
│   └── index.html            Review queue and professor cleanup
├── assets/
│   ├── css/styles.css
│   └── js/
│       ├── config.js         Supabase URL and anon key
│       ├── supabase.js       Client setup
│       ├── constants.js      Campus and college lists
│       ├── ui.js             Shared helpers
│       ├── search.js
│       ├── add-professor.js
│       ├── professor.js
│       ├── admin-login.js
│       └── admin.js
├── supabase/
│   ├── schema.sql            Tables, view, functions, trigger
│   ├── policies.sql          Row level security
│   └── setup.md              Step by step setup
├── netlify.toml
└── robots.txt
```

## Data model

### professors

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key, generated |
| name | text | Saved exactly as typed, 2 to 120 characters |
| campus | text | Chosen from the campus list |
| college | text | Chosen from the college list |
| created_at | timestamptz | Defaults to now |

A trigram index on `name` keeps partial-name search fast.

### ratings

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key, generated |
| professor_id | uuid | References `professors`, deleted with the professor |
| stars | smallint | 1 to 5 |
| subject | text | Subject the student took, up to 120 characters |
| comment | text | Up to 1500 characters |
| status | text | `pending`, `published`, or `hidden`, defaults to `pending` |
| upvote_count | integer | Kept in sync by a trigger, never written by clients |
| created_at | timestamptz | Defaults to now |

### upvotes

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key, generated |
| rating_id | uuid | References `ratings`, deleted with the rating |
| browser_id | text | Random ID from `localStorage`, not a person |
| created_at | timestamptz | Defaults to now |

A unique constraint on `rating_id` and `browser_id` blocks a second upvote from
the same browser.

### admins

| Column | Type | Notes |
| --- | --- | --- |
| user_id | uuid | References `auth.users` |
| email | text | Copied from the auth user for reference |
| created_at | timestamptz | Defaults to now |

Passwords are handled by Supabase Auth and are never stored in this table.

### professor_summary view

Joins professors with their published ratings and returns the average rating,
rounded to one decimal, and the rating count. Runs with the querying user's
permissions, so the public only sees published ratings through it.

## Security rules

Row level security is on for all four tables.

| Table | anon | authenticated admin |
| --- | --- | --- |
| professors | Select all, insert new | Delete |
| ratings | Select published, insert pending | Select all, update status, delete |
| upvotes | Insert | Insert |
| admins | No access | No direct access |

Notable details:

- A student insert must set `status = 'pending'`. A client cannot publish its
  own post.
- `upvote_count` is updated by a security definer trigger, so clients never get
  update rights on `ratings`.
- `is_admin()` is a security definer function that checks `admins` for
  `auth.uid()`. Admin policies call it.
- The `admins` table has no policies at all. Rows are added from the Supabase
  SQL editor or dashboard.
- The anon key is public by design. The service role key must never appear in
  this repository or in browser code.

## Configuration

`assets/js/config.js` holds two values:

```js
export const SUPABASE_URL = 'https://your-project.supabase.co';
export const SUPABASE_ANON_KEY = 'your-anon-key';
```

Copy them from Supabase under Project Settings, API. The publishable key works
here too. When the placeholders are still in place, pages show a setup notice
instead of failing silently.

## Local development

```
python3 -m http.server 8080
```

Open http://localhost:8080. A plain file open will not work because the pages
use JavaScript modules.

## Deployment

1. Push to `main`.
2. In Netlify, import the repository.
3. Build command: leave empty. Publish directory: `.`.
4. Deploy.

`netlify.toml` already sets the publish directory, so the defaults work.

## Known limits

- Clearing browser storage allows another upvote. The unique constraint blocks
  repeats per browser ID, not per person.
- Anyone can insert a professor or rating through the API, the same as through
  the site. The review queue and professor cleanup are the defense.
- Pending ratings are not readable by the student who submitted them, so there
  is no "my pending posts" view.
- Duplicate professors are expected by design. Admins remove clear duplicates.
- No rate limiting. If spam becomes a problem, add a Supabase edge function or
  a CAPTCHA in front of the insert calls.
