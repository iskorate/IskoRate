// Options for the campus and college dropdowns. Keep this list in sync with
// the database validation in server/routes.

export const CAMPUSES = [
  'Main Campus (Sta. Mesa)',
  'Bataan Campus',
  'Batangas Campus',
  'Cavite Campus',
  'Laguna Campus',
  'Maragondon Campus',
  'Mulanay Campus',
  'Quezon City Campus',
  'San Juan Campus',
  'Santa Maria Campus',
  'Taguig Campus',
  'Unisan Campus',
] as const;

export const COLLEGES = [
  'College of Accountancy and Finance',
  'College of Architecture and Fine Arts',
  'College of Arts and Letters',
  'College of Business Administration',
  'College of Communication',
  'College of Computer and Information Sciences',
  'College of Education',
  'College of Engineering',
  'College of Human Kinetics',
  'College of Law',
  'College of Nursing',
  'College of Political Science and Public Administration',
  'College of Science',
  'College of Social Sciences and Development',
  'College of Tourism and Hospitality Management',
  'Institute of Technology',
] as const;

export const RATING_STATUSES = ['pending', 'published', 'hidden'] as const;

export type Campus = (typeof CAMPUSES)[number];
export type College = (typeof COLLEGES)[number];
export type RatingStatus = (typeof RATING_STATUSES)[number];
