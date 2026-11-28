import type { RatingStatus } from '../shared/constants';

export type ProfessorSummary = {
  id: string;
  name: string;
  campus: string;
  college: string;
  averageRating: number;
  ratingCount: number;
};

export type PublishedRating = {
  id: string;
  stars: number;
  subject: string;
  comment: string;
  upvoteCount: number;
  createdAt: string;
};

export type FeedRating = PublishedRating & {
  professor: {
    id: string;
    name: string;
    campus: string;
    college: string;
  };
};

export type AdminRating = PublishedRating & {
  status: RatingStatus;
  professor: {
    name: string;
    campus: string;
    college: string;
  };
};

export type AdminMe = {
  email: string;
};

export type FeedbackState = {
  type: 'success' | 'danger' | 'warning';
  message: string;
} | null;

export type SiteStats = {
  professors: number;
  publishedRatings: number;
};
