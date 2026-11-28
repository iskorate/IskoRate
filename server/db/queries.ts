import { and, asc, desc, eq, ilike, sql } from 'drizzle-orm';
import type { RatingStatus } from '../../shared/constants';
import { db } from './index';
import { professors, ratings } from './schema';

const publishedStats = db
  .select({
    professorId: ratings.professorId,
    averageRating: sql<number>`round(avg(${ratings.stars})::numeric, 1)::float`.as('average_rating'),
    ratingCount: sql<number>`count(*)::int`.as('rating_count'),
  })
  .from(ratings)
  .where(eq(ratings.status, 'published'))
  .groupBy(ratings.professorId)
  .as('published_stats');

const summaryColumns = {
  id: professors.id,
  name: professors.name,
  campus: professors.campus,
  college: professors.college,
  averageRating: sql<number>`coalesce(${publishedStats.averageRating}, 0)`,
  ratingCount: sql<number>`coalesce(${publishedStats.ratingCount}, 0)`,
};

export type ProfessorSummary = {
  id: string;
  name: string;
  campus: string;
  college: string;
  averageRating: number;
  ratingCount: number;
};

export function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, '\\$&').trim();
}

export async function listProfessorSummaries(filters: {
  q?: string;
  campus?: string;
  college?: string;
  sort?: 'name' | 'rating' | 'reviews';
  limit?: number;
}) {
  const conditions = [];

  if (filters.q) {
    conditions.push(ilike(professors.name, `%${escapeLike(filters.q)}%`));
  }
  if (filters.campus) {
    conditions.push(eq(professors.campus, filters.campus));
  }
  if (filters.college) {
    conditions.push(eq(professors.college, filters.college));
  }

  const order =
    filters.sort === 'rating'
      ? [
          desc(sql`coalesce(${publishedStats.averageRating}, 0)`),
          desc(sql`coalesce(${publishedStats.ratingCount}, 0)`),
          asc(professors.name),
        ]
      : filters.sort === 'reviews'
        ? [desc(sql`coalesce(${publishedStats.ratingCount}, 0)`), asc(professors.name)]
        : [asc(professors.name)];

  return db
    .select(summaryColumns)
    .from(professors)
    .leftJoin(publishedStats, eq(publishedStats.professorId, professors.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(...order)
    .limit(filters.limit ?? 100);
}

export async function getProfessorSummary(id: string) {
  const [row] = await db
    .select(summaryColumns)
    .from(professors)
    .leftJoin(publishedStats, eq(publishedStats.professorId, professors.id))
    .where(eq(professors.id, id))
    .limit(1);

  return row;
}

export async function listPublishedRatings(professorId: string) {
  return db
    .select({
      id: ratings.id,
      stars: ratings.stars,
      subject: ratings.subject,
      comment: ratings.comment,
      upvoteCount: ratings.upvoteCount,
      createdAt: ratings.createdAt,
    })
    .from(ratings)
    .where(and(eq(ratings.professorId, professorId), eq(ratings.status, 'published')))
    .orderBy(desc(ratings.createdAt));
}

export type ReviewFeedSort = 'newest' | 'upvoted' | 'highest' | 'lowest';

export async function listReviewFeed(filters: {
  campus?: string;
  college?: string;
  sort?: ReviewFeedSort;
  limit?: number;
}) {
  const conditions = [eq(ratings.status, 'published')];

  if (filters.campus) {
    conditions.push(eq(professors.campus, filters.campus));
  }
  if (filters.college) {
    conditions.push(eq(professors.college, filters.college));
  }

  const order =
    filters.sort === 'upvoted'
      ? [desc(ratings.upvoteCount), desc(ratings.createdAt)]
      : filters.sort === 'highest'
        ? [desc(ratings.stars), desc(ratings.createdAt)]
        : filters.sort === 'lowest'
          ? [asc(ratings.stars), desc(ratings.createdAt)]
          : [desc(ratings.createdAt)];

  return db
    .select({
      id: ratings.id,
      stars: ratings.stars,
      subject: ratings.subject,
      comment: ratings.comment,
      upvoteCount: ratings.upvoteCount,
      createdAt: ratings.createdAt,
      professor: {
        id: professors.id,
        name: professors.name,
        campus: professors.campus,
        college: professors.college,
      },
    })
    .from(ratings)
    .innerJoin(professors, eq(professors.id, ratings.professorId))
    .where(and(...conditions))
    .orderBy(...order)
    .limit(filters.limit ?? 60);
}

export type AdminRatingStatus = RatingStatus | 'all';
export async function listAdminRatings(status: AdminRatingStatus) {
  return db
    .select({
      id: ratings.id,
      stars: ratings.stars,
      subject: ratings.subject,
      comment: ratings.comment,
      status: ratings.status,
      upvoteCount: ratings.upvoteCount,
      createdAt: ratings.createdAt,
      professor: {
        name: professors.name,
        campus: professors.campus,
        college: professors.college,
      },
    })
    .from(ratings)
    .innerJoin(professors, eq(professors.id, ratings.professorId))
    .where(status === 'all' ? undefined : eq(ratings.status, status))
    .orderBy(desc(ratings.createdAt))
    .limit(200);
}
