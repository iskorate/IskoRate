# IskoRate plan

Target release: December 12, 2026. Buffer week: December 13 to 19.

## Goal

One searchable site where PUP students from every campus can read and leave
anonymous professor feedback, with admins approving every post before it is
published.

## Who it serves

- Students: search, filter, read, rate, comment, and upvote. No account.
- Admins: the five group members. Review queue, publish, hide, delete.

Professors do not get accounts. There is no mobile app, only a site that works
on phone browsers.

## Scope for the first version

1. Professor search with partial-name matching and campus or college filters.
2. Add a professor. Names are saved exactly as typed and never merged.
3. Anonymous rating with 1 to 5 stars, the subject taken, and a comment. New
   posts are held as pending.
4. Professor page with average rating, published comments, upvotes, and sorting
   by newest or most upvoted. One upvote per browser per comment.
5. Admin panel with a review queue, publish, hide, delete post, and delete a
   professor entry together with its ratings.

## Out of scope for now

- Automatic merging of duplicate professors
- Report button for published posts
- Editing professor details after creation
- Difficulty, workload, or would-take-again ratings
- Quick tags such as "strict grader"
- Side-by-side professor comparison
- Top-rated lists or college rankings
- Admin notifications for new posts

Permanent exclusions: student accounts, professor accounts, and a separate
mobile app.

## Sprints

| Sprint | Dates | Output |
| --- | --- | --- |
| Planning and setup | Nov 14 to 20 | Documentation, Jira board, accounts |
| UI/UX design | Nov 17 to 22 | Wireframes and mockups |
| Sprint 1 | Nov 21 to 27 | Schema, search, add professor, page layouts |
| Sprint 2 | Nov 28 to Dec 4 | Professor page, rating form, admin login and queue |
| Sprint 3 | Dec 5 to 9 | Filters, upvotes, sorting, delete professor |
| Testing | Dec 8 to 11 | Test cases, bug fixes |
| Deployment | Dec 11 to 12 | Cloudflare Workers and Neon release, user and admin guides |
| Buffer | Dec 13 to 19 | Fixes and presentation preparation |

## Current status

The app has been rebuilt on the final stack:

- React and Vite SPA for search, add professor, professor profile, and admin
- Express API with PostgreSQL and Drizzle migrations
- Search, add professor, rating, upvote, and moderation endpoints
- Admin email/password sign-in with PBKDF2 hashes and database sessions
- Campus and college lists shared by the client and server
- Cloudflare Workers deployment with Workers assets, Neon PostgreSQL, and
  Drizzle migrations

Before the December 12 release:

- Run the student and admin test cases from the QA plan on the new stack.
- Check the full student and admin flow on a phone.
- Connect a custom domain if the team does not want to use `workers.dev`.
- Update the user guide and admin guide.
- Decide whether to add rate limiting or a CAPTCHA before opening the site to
  the public.

## Definition of done

A feature is done when it works on the deployed site, a student or admin can
finish the flow without errors, the change is merged to `main`, and the Jira
ticket is closed.

## Risks and responses

| Risk | Response |
| --- | --- |
| Limited web development experience | Keep features small, pair on hard tasks, use the docs |
| End-of-semester workload | Protect the Dec 12 target, use the buffer week |
| Scope creep | Re-estimate in Jira, drop low-priority items |
| Trolls and spam | Review queue before publishing, admins can delete |
| Slow approvals | Rotate admin duty, keep the queue quick to scan |
| Upvote manipulation | One upvote per browser, watch for repeated posts |
| Duplicate professors | Show campus and college, admins delete clear duplicates |
| Defamation and privacy | Posting rules, reject personal attacks, store no student data |
