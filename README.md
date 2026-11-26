# IskoRate

A Rate-a-Prof website for PUP students. Students search for a professor, read
ratings and comments from other Iskos, and post their own feedback without
creating an account. Every post goes through an admin review queue before it
appears on the site.

## Status

Sprint 1 baseline. The pages, Supabase schema, and admin panel are in place.
The database still has to be created in your own Supabase project, and the
project URL and anon key have to be filled in before the site can load data.

## Stack

- HTML, CSS, and JavaScript with Bootstrap 5
- Supabase for the database, API, and admin login
- Netlify for hosting

There is no build step. The files in this repository are the files that get
deployed.

## Running locally

1. Create a Supabase project and run `supabase/schema.sql`, then
   `supabase/policies.sql` in the SQL editor.
2. Create an admin user under Authentication, then add that user to the
   `admins` table.
3. Put the project URL and anon key in `assets/js/config.js`.
4. Serve the folder:

   ```
   python3 -m http.server 8080
   ```

   Open http://localhost:8080.

`supabase/setup.md` has the full setup, including the first admin account and
turning off public sign-ups.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Search and filter professors |
| `add-professor.html` | Add a professor who is not listed yet |
| `professor.html` | Professor profile, ratings, and upvotes |
| `admin/login.html` | Admin sign in |
| `admin/index.html` | Review queue and professor cleanup |

## Project documents

- `plan.md`: scope, sprints, and delivery plan
- `tech_stack.md`: stack, data model, and security rules

## Team

Alcones, Rhojem (frontend), Estuista, Mikylla Shane (QA), Gili, Clarisse Anne
(QA), Lopez, Hannah Christianne (project manager), Quilaton, Jennel (UI/UX,
backend, and database).

## License

MIT. See `LICENSE`.
