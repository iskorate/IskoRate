# IskoRate

A Rate-a-Prof website for PUP students. Students search for a professor, read
ratings and comments from other Iskos, and post their own feedback without
creating an account. Every post goes through an admin review queue before it
appears on the site.

## Stack

- React 19 + Vite + React Router
- Tailwind CSS 4 with shadcn/ui components (dark editorial theme)
- Express 5 API server
- PostgreSQL with Drizzle ORM
- Cloudflare Workers with static assets
- Cookie-based admin sessions with PBKDF2 password hashes

The SPA and the API run from the same repository. In development Vite serves
the UI and proxies `/api` to Express. In production the same Express app runs
on Cloudflare Workers through `cloudflare:node`, the SPA is served by Workers
static assets, and the Worker talks to Neon PostgreSQL over the serverless HTTP
driver. Local Node uses `node-postgres` instead.

## Requirements

- Node.js 20.19 or newer
- PostgreSQL 14 or newer with the `pg_trgm` extension available (the default
  Postgres image includes it), or a Neon PostgreSQL database
- A Cloudflare account and Wrangler login for Workers deployment

## Quick start

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

   Set `DATABASE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.

3. Start PostgreSQL. The included Compose file exposes it on port 5433:

   ```bash
   docker compose up -d
   ```

   Or point `DATABASE_URL` at an existing database and create the database
   yourself. For Neon, paste the project connection string directly into
   `.env`.

4. Create the tables, then create or update the admin account:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

   Open http://localhost:5173. The admin panel is at `/admin`.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite and the API together, with reload on both |
| `npm run dev:web` | Vite only |
| `npm run dev:api` | Express only |
| `npm run build` | Type-check and build the SPA into `dist/` |
| `npm run deploy` | Build and deploy the SPA and API to Cloudflare Workers |
| `npm start` | Run Express locally in production mode and serve `dist/` |
| `npm run typecheck` | TypeScript checks for SPA, API, and scripts |
| `npm run db:generate` | Generate a Drizzle migration after schema edits |
| `npm run db:migrate` | Apply migrations, enable `pg_trgm`, add the name index |
| `npm run db:seed` | Create or update the admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD` |
| `npm run db:studio` | Open Drizzle Studio |

## Project layout

```
.
├── index.html                Vite entry
├── src/
│   ├── components/           Layout, feedback, star input, cards, and ui/ shadcn primitives
│   ├── lib/                  API client, formatting, browser storage
│   ├── pages/                Home, professors, reviews, add professor, profile, admin
│   ├── App.tsx               Routes
│   ├── main.tsx              React entry
│   └── index.css             Tailwind entry and shadcn theme tokens
├── server/
│   ├── db/
│   │   ├── schema.ts         Drizzle schema for all tables
│   │   ├── queries.ts        Shared summary and moderation queries
│   │   ├── migrate.ts        Migration runner
│   │   └── index.ts          Drizzle client (node-postgres or Neon HTTP)
│   ├── routes/               Public, auth, and admin endpoints
│   ├── auth.ts               Sessions and admin middleware
│   ├── password.ts           PBKDF2 password hashing and verification
│   ├── validation.ts         Zod request schemas
│   ├── app.ts                Express app
│   └── index.ts              Local Node server entry
├── worker/
│   ├── index.ts              Cloudflare Worker entry
│   └── cloudflare.d.ts       Minimal cloudflare:node types
├── shared/constants.ts       Campus and college lists, shared by both sides
├── scripts/seed-admin.ts     Admin seeding
├── drizzle/                  Generated SQL migrations
├── public/                   Favicon and robots.txt
├── docker-compose.yml        Local PostgreSQL
├── wrangler.jsonc            Workers assets and configuration
└── .env.example              Configuration template
```

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Home: search, top-rated professors, recent reviews |
| `/professors` | Professor directory with filters and sorting |
| `/reviews` | Published review feed with sorting and campus filter |
| `/add-professor` | Add a professor who is not listed yet |
| `/professor/:id` | Professor profile, ratings, and upvotes |
| `/admin/login` | Admin sign in |
| `/admin` | Review queue and professor cleanup |

## API

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/stats` | Public | Professor and published review totals |
| `GET` | `/api/professors` | Public | Search with `q`, `campus`, `college`, `sort` |
| `POST` | `/api/professors` | Public | Add a professor |
| `GET` | `/api/professors/:id` | Public | Professor with published rating summary |
| `GET` | `/api/professors/:id/ratings` | Public | Published comments |
| `POST` | `/api/professors/:id/ratings` | Public | Submit a pending rating |
| `GET` | `/api/reviews` | Public | Published review feed with `sort`, `campus` |
| `POST` | `/api/ratings/:id/upvotes` | Public | Upvote with a browser id |
| `POST` | `/api/auth/login` | Public | Admin sign in |
| `GET` | `/api/auth/me` | Admin | Current admin |
| `POST` | `/api/auth/logout` | Admin | End the session |
| `GET` | `/api/admin/ratings` | Admin | Queue filtered by `status` |
| `PATCH` | `/api/admin/ratings/:id` | Admin | Publish or hide a post |
| `DELETE` | `/api/admin/ratings/:id` | Admin | Delete a post |
| `GET` | `/api/admin/professors` | Admin | Professors with rating counts |
| `DELETE` | `/api/admin/professors/:id` | Admin | Delete a professor and its ratings |

## Admin access

There is no public admin sign-up. `npm run db:seed` creates the first account
from `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 12 characters). Running it
again updates that account's password and clears its old sessions. To add more
admins, run the same script with different values or insert a PBKDF2 hash into
`admins` yourself.

Passwords are hashed with PBKDF2-SHA256 (100,000 iterations) through Web Crypto,
so the same code runs in Node and on Workers. Sessions are random tokens stored
hashed in the `sessions` table. The browser gets an `httpOnly`, `SameSite=Lax`
cookie that lasts seven days.

## Deployment

### Cloudflare Workers

The production deployment is a single Worker that serves the built SPA from
Workers assets and runs the Express API through `cloudflare:node`. It uses a
Neon PostgreSQL database with the serverless HTTP driver.

1. Sign in to Cloudflare:

   ```bash
   npx wrangler login
   ```

2. Put the production Neon connection string in `.env`, then run migrations and
   seed the admin once:

   ```bash
   npm run db:migrate
   npm run db:seed
   ```

3. Store the same connection string as a Worker secret:

   ```bash
   npx wrangler secret put DATABASE_URL
   ```

4. Deploy:

   ```bash
   npm run deploy
   ```

The Worker name, asset routing, and SPA fallback live in `wrangler.jsonc`. The
current deployment is at https://iskorate.jgabt.workers.dev. Add a custom domain
in the Cloudflare dashboard if needed.

### Node host

The repository still runs on a regular Node host:

1. Set `NODE_ENV=production`, `DATABASE_URL`, `ADMIN_EMAIL`, and
   `ADMIN_PASSWORD`.
2. Run `npm run db:migrate` and `npm run db:seed`.
3. Run `npm run build` and `npm start`.

Use HTTPS in production so the session cookie is sent with the `Secure` flag.

## Project documents

- `plan.md`: scope, sprints, and delivery plan
- `tech_stack.md`: stack, data model, API, and security notes

## Team

Alcones, Rhojem (frontend), Estuista, Mikylla Shane (QA), Gili, Clarisse Anne
(QA), Lopez, Hannah Christianne (project manager), Quilaton, Jennel (UI/UX,
backend, and database).

## License

MIT. See `LICENSE`.
