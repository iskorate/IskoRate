# Tech stack

Everything here runs locally with Node.js and PostgreSQL, and the same code
deploys as a single Cloudflare Worker with Workers static assets.

## Layers

| Layer | Choice | Notes |
| --- | --- | --- |
| Frontend | React 19, Vite 8, React Router 7 | SPA routes for search, add professor, profile, and admin |
| UI | Tailwind CSS 4 and shadcn/ui | Components live in `src/components/ui`. Theme tokens and the dark palette live in `src/index.css`. |
| API | Express 5 | JSON API under `/api`, validation with Zod |
| Database | PostgreSQL 14+ (Neon in production) | Four tables plus a sessions table, foreign keys, and checks |
| ORM | Drizzle ORM and Drizzle Kit | Typed queries and generated SQL migrations in `drizzle/` |
| Local DB driver | `node-postgres` (`pg`) | Used by the Express dev server and Node scripts |
| Worker DB driver | `@neondatabase/serverless` HTTP | No long-lived TCP pools inside Workers |
| Auth | Admin email + password, PBKDF2, database sessions | `httpOnly`, `SameSite=Lax` cookie; tokens stored hashed |
| Hosting | Cloudflare Workers + static assets | `cloudflare:node` runs Express for `/api/*`; assets serve the SPA |

## Versions

- React 19.3, React Router 7.18
- Vite 8.4, TypeScript 7
- Express 5.3, Zod 4
- Drizzle ORM 0.45, Drizzle Kit 0.31
- Neon serverless driver 1.x, Wrangler 4.x
- PostgreSQL 17 in `docker-compose.yml`; anything 14+ works
- Tailwind CSS 4.3, shadcn/ui (new-york), Lucide icons

The versions in `package.json` and `package-lock.json` are the ones that were
built and tested.

## Repository layout

```
.
├── index.html                Vite entry
├── src/
│   ├── components/           Layout, feedback, star input, professor card
│   ├── lib/                  API client, formatting, browser storage
│   ├── pages/                Search, add professor, professor, admin, 404
│   ├── App.tsx               Routes and scroll restoration
│   ├── main.tsx              React entry and CSS imports
│   └── styles.css            Brand styles
├── server/
│   ├── db/
│   │   ├── schema.ts         Drizzle tables and relations
│   │   ├── queries.ts        Professor summaries and moderation queries
│   │   ├── migrate.ts        Migration runner and pg_trgm index
│   │   └── index.ts          Lazy Drizzle client for pg or Neon HTTP
│   ├── routes/
│   │   ├── public.ts         Search, professor, rating, upvote
│   │   ├── auth.ts           Login, me, logout
│   │   └── admin.ts          Queue and professor cleanup
│   ├── auth.ts               Session creation, hashing, middleware
│   ├── password.ts           PBKDF2-SHA256 hashing via Web Crypto
│   ├── validation.ts         Zod request schemas
│   ├── app.ts                Express app and static serving
│   └── index.ts              Local Node server entry and shutdown
├── worker/
│   ├── index.ts              Cloudflare Worker entry
│   └── cloudflare.d.ts       Minimal cloudflare:node types
├── shared/constants.ts       Campus and college lists
├── scripts/seed-admin.ts     Admin seeding
├── drizzle/                  Generated migrations and metadata
├── public/                   Favicon and robots.txt
├── docker-compose.yml        Local PostgreSQL on port 5433
├── wrangler.jsonc            Workers assets and configuration
└── .env.example              Configuration template
```

## Data model

### professors

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key, generated |
| name | text | Saved exactly as typed, 2 to 120 characters |
| campus | text | Validated against the shared campus list |
| college | text | Validated against the shared college list |
| created_at | timestamptz | Defaults to now |

A GIN trigram index on `name` keeps partial-name search fast. The migration
runner enables `pg_trgm` and creates the index after applying migrations.

### ratings

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key, generated |
| professor_id | uuid | References `professors`, deleted with the professor |
| stars | smallint | 1 to 5 |
| subject | text | Subject taken, 1 to 120 characters |
| comment | text | 1 to 1500 characters |
| status | text | `pending`, `published`, or `hidden`; defaults to `pending` |
| upvote_count | integer | Updated by the API in the same transaction as the upvote |
| created_at | timestamptz | Defaults to now |

`ratings_professor_idx` supports loading one professor's comments by status and
date.

### upvotes

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key, generated |
| rating_id | uuid | References `ratings`, deleted with the rating |
| browser_id | text | Random ID from `localStorage`, not a person |
| created_at | timestamptz | Defaults to now |

A unique constraint on `rating_id` and `browser_id` blocks a second upvote from
the same browser. The API inserts the upvote inside a transaction and only
increments `upvote_count` when a new row was actually inserted.

### admins

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key, generated |
| email | text | Unique sign-in address |
| password_hash | text | PBKDF2-SHA256 hash, never a plain password |
| created_at | timestamptz | Defaults to now |

### sessions

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key, generated |
| admin_id | uuid | References `admins`, deleted with the admin |
| token_hash | text | SHA-256 hash of the random cookie token |
| expires_at | timestamptz | Seven days after sign in |
| created_at | timestamptz | Defaults to now |

Expired sessions are cleaned up when a new session is created and rejected by
the auth check.

### Professor summaries

Professor cards need an average and a count from published ratings only. The
API builds this with a grouped subquery in `server/db/queries.ts`, so public
searches never read pending or hidden posts.

## API

All responses are JSON. Validation errors return `400`, missing admin sessions
return `401`, missing records return `404`, and unexpected failures return
`500` with a generic message.

| Method | Path | Access |
| --- | --- | --- |
| `GET` | `/api/health` | Public |
| `GET` | `/api/professors?q=&campus=&college=` | Public |
| `POST` | `/api/professors` | Public |
| `GET` | `/api/professors/:id` | Public |
| `GET` | `/api/professors/:id/ratings` | Public, published only |
| `POST` | `/api/professors/:id/ratings` | Public, always `pending` |
| `POST` | `/api/ratings/:id/upvotes` | Public, published only |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/auth/me` | Admin |
| `POST` | `/api/auth/logout` | Admin |
| `GET` | `/api/admin/ratings?status=` | Admin |
| `PATCH` | `/api/admin/ratings/:id` | Admin |
| `DELETE` | `/api/admin/ratings/:id` | Admin |
| `GET` | `/api/admin/professors?q=` | Admin |
| `DELETE` | `/api/admin/professors/:id` | Admin |

## Security rules

- The API never trusts a client-supplied rating status. Public submissions are
  inserted as `pending`.
- Only published ratings are returned by public list and upvote endpoints.
- Admin routes run through `requireAdmin`, which checks the session cookie
  against a hashed token in the database and an unexpired session.
- Admin passwords are hashed with PBKDF2-SHA256 using 100,000 iterations and a
  random 16-byte salt through Web Crypto. Session tokens are random 32-byte
  values and are stored only as SHA-256 hashes.
- The session cookie is `httpOnly`, `SameSite=Lax`, and `Secure` in production.
- Campus, college, star, length, status, and browser-id values are validated on
  the server with Zod and by database check constraints.
- Upvotes are unique per rating and browser id.
- `X-Content-Type-Options` and `Referrer-Policy` headers are set by Express.

## Configuration

`.env` is ignored by git. Copy `.env.example` and set:

```dotenv
DATABASE_URL=postgres://iskorate:iskorate@localhost:5433/iskorate
PORT=3001
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=change-this-password
```

`NODE_ENV=production` switches the Node server to production mode: secure
cookies, trusted proxy, and serving `dist/` with an SPA fallback. On Workers the
same secure-cookie behavior is enabled by the Worker build.

The production `DATABASE_URL` is also stored as a Worker secret:

```bash
npx wrangler secret put DATABASE_URL
```

## Local development

```bash
npm install
cp .env.example .env
docker compose up -d
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to `http://localhost:3001`.
`npm run dev` reloads the API on server changes and the SPA through Vite.

Without Docker, point `DATABASE_URL` at any local PostgreSQL database, run
`npm run db:migrate`, and continue. The `pg_trgm` extension must be available.

## Deployment

### Cloudflare Workers

1. Provision Neon PostgreSQL and put its connection string in `.env`.
2. Run `npm run db:migrate` and `npm run db:seed` once.
3. Store the connection string as a Worker secret:
   `npx wrangler secret put DATABASE_URL`.
4. Run `npm run deploy`.

`wrangler.jsonc` uploads `dist/` as static assets, sets the SPA fallback, and
routes `/api/*` to the Worker first. The Worker uses `cloudflare:node` to run
the Express app and `@neondatabase/serverless` to query Neon over HTTP, which
avoids long-lived TCP pools inside the Workers runtime.

### Node host

1. Provision PostgreSQL and set the environment variables.
2. `npm ci`
3. `npm run build`
4. `npm run db:migrate`
5. `npm run db:seed` once
6. `npm start`

The Node process must serve both the API and `dist/`. Static-only hosting is
not enough because admin auth, moderation, and writes need the Express server.

## Known limits

- Clearing browser storage allows another upvote. The unique constraint blocks
  repeats per browser ID, not per person.
- Anyone can submit a professor or rating through the API, the same as through
  the site. The review queue and professor cleanup are the defense. There is no
  rate limiting or CAPTCHA yet.
- Pending ratings are not readable by the student who submitted them, so there
  is no "my pending posts" view.
- Duplicate professors are expected by design. Admins remove clear duplicates.
- Updating a professor after creation is not supported; admins can delete and
  re-add.
- There is no password reset flow or admin management UI. Rerun
  `npm run db:seed` with a new password, or manage `admins` through Drizzle
  Studio.
