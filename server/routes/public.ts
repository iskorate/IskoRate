import { and, eq, sql } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db';
import { getProfessorSummary, listProfessorSummaries, listPublishedRatings, listReviewFeed } from '../db/queries';
import { professors, ratings } from '../db/schema';
import {
  createProfessorSchema,
  createRatingSchema,
  createUpvoteSchema,
  firstIssue,
  idSchema,
  professorFilterSchema,
  reviewFeedSchema,
} from '../validation';

export const publicRouter = Router();

publicRouter.get('/stats', async (_req, res) => {
  const result = await db.execute(sql`
    select
      (select count(*)::int from professors) as professors,
      (select count(*)::int from ratings where status = 'published') as published_ratings
  `);

  const row = (result.rows as { professors: number; published_ratings: number }[])[0];

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    professors: row?.professors ?? 0,
    publishedRatings: row?.published_ratings ?? 0,
  });
});

publicRouter.get('/reviews', async (req, res) => {
  const parsed = reviewFeedSchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({ error: firstIssue(parsed.error) });
    return;
  }

  const rows = await listReviewFeed({ ...parsed.data, limit: parsed.data.limit ?? 60 });
  res.json(rows);
});

publicRouter.get('/professors', async (req, res) => {
  const parsed = professorFilterSchema.safeParse(req.query);

  if (!parsed.success) {
    res.status(400).json({ error: firstIssue(parsed.error) });
    return;
  }

  const rows = await listProfessorSummaries({ ...parsed.data, limit: parsed.data.limit ?? 100 });
  res.json(rows);
});

publicRouter.post('/professors', async (req, res) => {
  const parsed = createProfessorSchema.safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: firstIssue(parsed.error) });
    return;
  }

  const [row] = await db.insert(professors).values(parsed.data).returning({ id: professors.id });

  res.status(201).json({ id: row.id });
});

publicRouter.get('/professors/:id', async (req, res) => {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    res.status(400).json({ error: firstIssue(parsed.error) });
    return;
  }

  const summary = await getProfessorSummary(parsed.data);

  if (!summary) {
    res.status(404).json({ error: 'That professor is not on IskoRate.' });
    return;
  }

  res.json(summary);
});

publicRouter.get('/professors/:id/ratings', async (req, res) => {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    res.status(400).json({ error: firstIssue(parsed.error) });
    return;
  }

  const rows = await listPublishedRatings(parsed.data);
  res.json(rows);
});

publicRouter.post('/professors/:id/ratings', async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  const body = createRatingSchema.safeParse(req.body);

  if (!id.success) {
    res.status(400).json({ error: firstIssue(id.error) });
    return;
  }
  if (!body.success) {
    res.status(400).json({ error: firstIssue(body.error) });
    return;
  }

  const [professor] = await db
    .select({ id: professors.id })
    .from(professors)
    .where(eq(professors.id, id.data))
    .limit(1);

  if (!professor) {
    res.status(404).json({ error: 'That professor is not on IskoRate.' });
    return;
  }

  const [row] = await db
    .insert(ratings)
    .values({
      professorId: professor.id,
      stars: body.data.stars,
      subject: body.data.subject,
      comment: body.data.comment,
      status: 'pending',
    })
    .returning({ id: ratings.id, status: ratings.status });

  res.status(201).json(row);
});

publicRouter.post('/ratings/:id/upvotes', async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  const body = createUpvoteSchema.safeParse(req.body);

  if (!id.success) {
    res.status(400).json({ error: firstIssue(id.error) });
    return;
  }
  if (!body.success) {
    res.status(400).json({ error: firstIssue(body.error) });
    return;
  }

  const [rating] = await db
    .select({ id: ratings.id })
    .from(ratings)
    .where(and(eq(ratings.id, id.data), eq(ratings.status, 'published')))
    .limit(1);

  if (!rating) {
    res.status(404).json({ error: 'That comment is not available.' });
    return;
  }

  // One statement keeps the insert and the counter bump atomic without an
  // interactive transaction, which the Neon HTTP driver does not support.
  const result = await db.execute(sql`
    with inserted as (
      insert into upvotes (rating_id, browser_id)
      values (${rating.id}, ${body.data.browserId})
      on conflict (rating_id, browser_id) do nothing
      returning rating_id
    )
    update ratings
    set upvote_count = upvote_count + 1
    where id = ${rating.id}
      and exists (select 1 from inserted)
    returning upvote_count
  `);

  const updatedRows = result.rows as { upvote_count: number }[];

  if (updatedRows.length > 0) {
    res.json({ upvoteCount: updatedRows[0].upvote_count, added: true });
    return;
  }

  const [row] = await db
    .select({ upvoteCount: ratings.upvoteCount })
    .from(ratings)
    .where(eq(ratings.id, rating.id))
    .limit(1);

  res.json({ upvoteCount: row?.upvoteCount ?? 0, added: false });
});
