import { z } from 'zod';
import { CAMPUSES, COLLEGES, RATING_STATUSES } from '../shared/constants';

export const idSchema = z.string().uuid('That id is not valid.');

export const createProfessorSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter the professor name, at least 2 characters.')
    .max(120, 'Keep the professor name under 120 characters.'),
  campus: z.enum(CAMPUSES, 'Choose a valid campus.'),
  college: z.enum(COLLEGES, 'Choose a valid college or department.'),
});

export const professorFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  campus: z.enum(CAMPUSES).optional(),
  college: z.enum(COLLEGES).optional(),
  sort: z.enum(['name', 'rating', 'reviews']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const reviewFeedSchema = z.object({
  campus: z.enum(CAMPUSES).optional(),
  college: z.enum(COLLEGES).optional(),
  sort: z.enum(['newest', 'upvoted', 'highest', 'lowest']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export const createRatingSchema = z.object({
  stars: z.number().int().min(1, 'Choose 1 to 5 stars.').max(5, 'Choose 1 to 5 stars.'),
  subject: z
    .string()
    .trim()
    .min(1, 'Enter the subject you took.')
    .max(120, 'Keep the subject under 120 characters.'),
  comment: z
    .string()
    .trim()
    .min(1, 'Write a comment about the professor.')
    .max(1500, 'Keep the comment under 1500 characters.'),
});

export const createUpvoteSchema = z.object({
  browserId: z
    .string()
    .regex(/^[A-Za-z0-9-]{8,64}$/, 'That browser id is not valid.'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email.').max(254),
  password: z.string().min(1, 'Enter your password.').max(200),
});

export const updateRatingSchema = z.object({
  status: z.enum(['published', 'hidden']),
});

export const adminStatusFilterSchema = z.enum([...RATING_STATUSES, 'all']);

export function firstIssue(error: z.ZodError) {
  return error.issues[0]?.message ?? 'That request is not valid.';
}
