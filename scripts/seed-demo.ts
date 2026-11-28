import 'dotenv/config';
import { and, eq } from 'drizzle-orm';
import { closePool, db } from '../server/db';
import { professors, ratings } from '../server/db/schema';
import type { Professor } from '../server/db/schema';
import type { RatingStatus } from '../shared/constants';

type DemoRating = {
  stars: number;
  subject: string;
  comment: string;
  status?: RatingStatus;
  upvotes?: number;
  daysAgo?: number;
};

type DemoProfessor = {
  name: string;
  campus: string;
  college: string;
  ratings: DemoRating[];
};

const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);

const DEMO: DemoProfessor[] = [
  {
    name: 'Elena Marquez',
    campus: 'Main Campus (Sta. Mesa)',
    college: 'College of Computer and Information Sciences',
    ratings: [
      {
        stars: 5,
        subject: 'Data Structures',
        comment:
          'Explains the tradeoffs before showing any code, so the implementation finally makes sense. Recitations are strict but the consultations are genuinely helpful.',
        upvotes: 14,
        daysAgo: 6,
      },
      {
        stars: 5,
        subject: 'Discrete Mathematics',
        comment:
          'Proofs are taught step by step on the board. She stays after class for anyone who asks questions, and her practice sets mirror the long exam closely.',
        upvotes: 9,
        daysAgo: 24,
      },
      {
        stars: 4,
        subject: 'Data Structures',
        comment:
          'Heavy problem sets almost every week, but you learn a lot. Recorded lectures help when a topic does not click the first time.',
        upvotes: 5,
        daysAgo: 58,
      },
      {
        stars: 5,
        subject: 'Algorithms',
        comment:
          'The project was hard but fair, and feedback came with concrete suggestions instead of just a grade. Would take her again.',
        status: 'pending',
        daysAgo: 2,
      },
    ],
  },
  {
    name: 'Rafael Villanueva',
    campus: 'Main Campus (Sta. Mesa)',
    college: 'College of Engineering',
    ratings: [
      {
        stars: 5,
        subject: 'Thermodynamics',
        comment:
          'Uses real plant examples for every cycle, which makes the equations less abstract. The board work is fast, so sit near the front.',
        upvotes: 11,
        daysAgo: 12,
      },
      {
        stars: 4,
        subject: 'Fluid Mechanics',
        comment:
          'Expects you to read before class and will call on people. Fair grader, and the lab reports are graded on process, not just the final answer.',
        upvotes: 6,
        daysAgo: 33,
      },
      {
        stars: 3,
        subject: 'Thermodynamics',
        comment:
          'Knows the subject deeply, but the pace is unforgiving if you miss a week. Consultation hours fill up quickly.',
        upvotes: 3,
        daysAgo: 71,
      },
      {
        stars: 3,
        subject: 'Fluid Mechanics',
        comment:
          'Long exams are mostly derivation. The formula sheet helps, but only if you already understand where each term comes from.',
        upvotes: 2,
        daysAgo: 96,
      },
      {
        stars: 2,
        subject: 'Thermodynamics',
        comment: 'Too fast for me during the first half of the term.',
        status: 'pending',
        daysAgo: 1,
      },
    ],
  },
  {
    name: 'Imelda Bautista',
    campus: 'Main Campus (Sta. Mesa)',
    college: 'College of Arts and Letters',
    ratings: [
      {
        stars: 5,
        subject: 'Philippine Literature',
        comment:
          'Discussions feel like a book club in the best way. She connects every reading to current events, and the reflections are graded on thought rather than length.',
        upvotes: 12,
        daysAgo: 9,
      },
      {
        stars: 4,
        subject: 'Rizal',
        comment:
          'Clear expectations and a manageable workload. Group reporting takes a big part of the grade, so choose your group early.',
        upvotes: 7,
        daysAgo: 41,
      },
      {
        stars: 4,
        subject: 'Philippine Literature',
        comment:
          'She remembers everyone by name and encourages quiet students to speak. The final paper is long but the outline is checked in advance.',
        upvotes: 4,
        daysAgo: 83,
      },
    ],
  },
  {
    name: 'Nestor Aquino',
    campus: 'Main Campus (Sta. Mesa)',
    college: 'College of Business Administration',
    ratings: [
      {
        stars: 4,
        subject: 'Business Statistics',
        comment:
          'Walks through Excel exercises slowly enough to follow. Quizzes are open notes, but the case analysis is where most of the grade comes from.',
        upvotes: 8,
        daysAgo: 15,
      },
      {
        stars: 3,
        subject: 'Financial Management',
        comment:
          'Straightforward lectures and a predictable exam format. The textbook is required for the problem sets.',
        upvotes: 2,
        daysAgo: 47,
      },
      {
        stars: 2,
        subject: 'Business Statistics',
        comment:
          'Examples in class are simpler than the exam. Ask for extra practice sets if you are not confident with the formulas.',
        upvotes: 1,
        daysAgo: 88,
      },
    ],
  },
  {
    name: 'Lorna Castillo',
    campus: 'Main Campus (Sta. Mesa)',
    college: 'College of Science',
    ratings: [
      {
        stars: 5,
        subject: 'Organic Chemistry',
        comment:
          'Mechanisms are drawn out step by step and she repeats the tricky ones without being asked. Lab safety is strict but the experiments are worth it.',
        upvotes: 15,
        daysAgo: 4,
      },
      {
        stars: 5,
        subject: 'Biochemistry',
        comment:
          'The worksheets are basically a preview of the exam. She answers questions patiently even when the whole class is confused.',
        upvotes: 10,
        daysAgo: 29,
      },
      {
        stars: 4,
        subject: 'Organic Chemistry',
        comment:
          'A lot of memorization, but her mnemonics actually stick. The lab practical is the hardest part of the term.',
        upvotes: 6,
        daysAgo: 64,
      },
    ],
  },
  {
    name: 'Miguel Salazar',
    campus: 'Bataan Campus',
    college: 'College of Education',
    ratings: [
      {
        stars: 4,
        subject: 'Assessment of Learning',
        comment:
          'Gives sample rubrics before every output, so you know exactly how you will be graded. Demo teaching feedback is specific and kind.',
        upvotes: 7,
        daysAgo: 18,
      },
      {
        stars: 4,
        subject: 'Foundations of Education',
        comment:
          'Readings are dense but the class discussions break them down. Attendance matters because much of the exam comes from discussion.',
        upvotes: 3,
        daysAgo: 52,
      },
      {
        stars: 4,
        subject: 'Assessment of Learning',
        comment:
          'Organized modules and prompt replies to messages. Group outputs can pile up near the end of the term.',
        upvotes: 2,
        daysAgo: 79,
      },
    ],
  },
  {
    name: 'Grace Domingo',
    campus: 'Bataan Campus',
    college: 'College of Nursing',
    ratings: [
      {
        stars: 5,
        subject: 'Anatomy and Physiology',
        comment:
          'Uses models and diagrams in every lecture, which helps for the practical exam. She gives a study guide a week before the shifting exam.',
        upvotes: 13,
        daysAgo: 7,
      },
      {
        stars: 4,
        subject: 'Health Assessment',
        comment:
          'Return demonstrations are checked one by one, so everyone gets feedback. Strict on hand hygiene, and it shows during duty.',
        upvotes: 8,
        daysAgo: 26,
      },
      {
        stars: 4,
        subject: 'Anatomy and Physiology',
        comment:
          'Fast-paced because the coverage is huge, but she uploads her slides and answers questions after class.',
        upvotes: 5,
        daysAgo: 61,
      },
    ],
  },
  {
    name: 'Benedict Tan',
    campus: 'Quezon City Campus',
    college: 'College of Computer and Information Sciences',
    ratings: [
      {
        stars: 4,
        subject: 'Web Systems and Technologies',
        comment:
          'The project is a small full-stack app, and the milestones keep the group from cramming. Code reviews in class are useful if you ask for them.',
        upvotes: 9,
        daysAgo: 11,
      },
      {
        stars: 3,
        subject: 'Database Management Systems',
        comment:
          'Lectures cover the theory well, but the lab exercises are where the real learning happens. The final project grading rubric is detailed.',
        upvotes: 4,
        daysAgo: 39,
      },
      {
        stars: 3,
        subject: 'Web Systems and Technologies',
        comment:
          'Expects you to be comfortable with the basics already. Not the class to take if you are still learning HTML and CSS.',
        upvotes: 2,
        daysAgo: 74,
      },
      {
        stars: 3,
        subject: 'Database Management Systems',
        comment: 'Good lecturer, but the deadline for the final project was tight.',
        status: 'hidden',
        daysAgo: 90,
      },
    ],
  },
];

async function ensureProfessor(demo: DemoProfessor): Promise<{ professor: Professor; created: boolean }> {
  const [existing] = await db
    .select()
    .from(professors)
    .where(and(eq(professors.name, demo.name), eq(professors.campus, demo.campus)))
    .limit(1);

  if (existing) {
    return { professor: existing, created: false };
  }

  const [created] = await db
    .insert(professors)
    .values({ name: demo.name, campus: demo.campus, college: demo.college })
    .returning();

  return { professor: created, created: true };
}

async function main() {
  let newProfessors = 0;
  let newRatings = 0;
  let skippedProfessors = 0;

  for (const demo of DEMO) {
    const { professor, created } = await ensureProfessor(demo);

    if (created) {
      newProfessors += 1;
    } else {
      skippedProfessors += 1;
    }

    const [existingRating] = await db
      .select({ id: ratings.id })
      .from(ratings)
      .where(eq(ratings.professorId, professor.id))
      .limit(1);

    if (existingRating) {
      console.log(`Skipped ratings for ${demo.name}: already has reviews.`);
      continue;
    }

    await db.insert(ratings).values(
      demo.ratings.map((rating) => ({
        professorId: professor.id,
        stars: rating.stars,
        subject: rating.subject,
        comment: rating.comment,
        status: rating.status ?? 'published',
        upvoteCount: rating.upvotes ?? 0,
        createdAt: daysAgo(rating.daysAgo ?? 30),
      })),
    );

    newRatings += demo.ratings.length;
  }

  console.log(
    `Demo data ready: ${newProfessors} professors and ${newRatings} reviews added, ${skippedProfessors} existing professors skipped.`,
  );

  await closePool();
}

main().catch(async (error) => {
  console.error(error);
  await closePool();
  process.exit(1);
});
