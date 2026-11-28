import { relations, sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const professors = pgTable(
  'professors',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    campus: text('campus').notNull(),
    college: text('college').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('professors_name_length', sql`char_length(btrim(${table.name})) between 2 and 120`),
    check('professors_campus_length', sql`char_length(btrim(${table.campus})) between 2 and 120`),
    check('professors_college_length', sql`char_length(btrim(${table.college})) between 2 and 160`),
  ],
);

export const ratings = pgTable(
  'ratings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    professorId: uuid('professor_id')
      .notNull()
      .references(() => professors.id, { onDelete: 'cascade' }),
    stars: smallint('stars').notNull(),
    subject: text('subject').notNull(),
    comment: text('comment').notNull(),
    status: text('status').notNull().default('pending'),
    upvoteCount: integer('upvote_count').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('ratings_professor_idx').on(table.professorId, table.status, table.createdAt),
    check('ratings_stars_range', sql`${table.stars} between 1 and 5`),
    check('ratings_subject_length', sql`char_length(btrim(${table.subject})) between 1 and 120`),
    check('ratings_comment_length', sql`char_length(btrim(${table.comment})) between 1 and 1500`),
    check('ratings_status_check', sql`${table.status} in ('pending', 'published', 'hidden')`),
    check('ratings_upvote_count_positive', sql`${table.upvoteCount} >= 0`),
  ],
);

export const upvotes = pgTable(
  'upvotes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ratingId: uuid('rating_id')
      .notNull()
      .references(() => ratings.id, { onDelete: 'cascade' }),
    browserId: text('browser_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('upvotes_rating_browser_unique').on(table.ratingId, table.browserId),
    check('upvotes_browser_id_format', sql`${table.browserId} ~ '^[A-Za-z0-9-]{8,64}$'`),
  ],
);

export const admins = pgTable(
  'admins',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check('admins_email_format', sql`${table.email} ~* '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$'`)],
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('sessions_expires_at_idx').on(table.expiresAt)],
);

export const professorsRelations = relations(professors, ({ many }) => ({
  ratings: many(ratings),
}));

export const ratingsRelations = relations(ratings, ({ one, many }) => ({
  professor: one(professors, {
    fields: [ratings.professorId],
    references: [professors.id],
  }),
  upvotes: many(upvotes),
}));

export const upvotesRelations = relations(upvotes, ({ one }) => ({
  rating: one(ratings, {
    fields: [upvotes.ratingId],
    references: [ratings.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  admin: one(admins, {
    fields: [sessions.adminId],
    references: [admins.id],
  }),
}));

export type Professor = typeof professors.$inferSelect;
export type NewProfessor = typeof professors.$inferInsert;
export type Rating = typeof ratings.$inferSelect;
export type NewRating = typeof ratings.$inferInsert;
export type Admin = typeof admins.$inferSelect;
