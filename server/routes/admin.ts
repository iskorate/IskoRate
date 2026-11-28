import { eq } from 'drizzle-orm';
import { Router } from 'express';
import { requireAdmin } from '../auth';
import { db } from '../db';
import { listAdminRatings, listProfessorSummaries } from '../db/queries';
import { professors, ratings } from '../db/schema';
import {
  adminStatusFilterSchema,
  firstIssue,
  idSchema,
  updateRatingSchema,
} from '../validation';

export const adminRouter = Router();

adminRouter.use(requireAdmin);

adminRouter.get('/ratings', async (req, res) => {
  const parsed = adminStatusFilterSchema.safeParse(req.query.status ?? 'pending');

  if (!parsed.success) {
    res.status(400).json({ error: 'Choose a valid status.' });
    return;
  }

  const rows = await listAdminRatings(parsed.data);
  res.json(rows);
});

adminRouter.patch('/ratings/:id', async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  const body = updateRatingSchema.safeParse(req.body);

  if (!id.success) {
    res.status(400).json({ error: firstIssue(id.error) });
    return;
  }
  if (!body.success) {
    res.status(400).json({ error: firstIssue(body.error) });
    return;
  }

  const [row] = await db
    .update(ratings)
    .set({ status: body.data.status })
    .where(eq(ratings.id, id.data))
    .returning({ id: ratings.id, status: ratings.status });

  if (!row) {
    res.status(404).json({ error: 'That post no longer exists.' });
    return;
  }

  res.json(row);
});

adminRouter.delete('/ratings/:id', async (req, res) => {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    res.status(400).json({ error: firstIssue(parsed.error) });
    return;
  }

  const [row] = await db
    .delete(ratings)
    .where(eq(ratings.id, parsed.data))
    .returning({ id: ratings.id });

  if (!row) {
    res.status(404).json({ error: 'That post no longer exists.' });
    return;
  }

  res.json({ id: row.id });
});

adminRouter.get('/professors', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
  const rows = await listProfessorSummaries({ q, limit: 500 });
  res.json(rows);
});

adminRouter.delete('/professors/:id', async (req, res) => {
  const parsed = idSchema.safeParse(req.params.id);

  if (!parsed.success) {
    res.status(400).json({ error: firstIssue(parsed.error) });
    return;
  }

  const [row] = await db
    .delete(professors)
    .where(eq(professors.id, parsed.data))
    .returning({ id: professors.id });

  if (!row) {
    res.status(404).json({ error: 'That professor no longer exists.' });
    return;
  }

  res.json({ id: row.id });
});
