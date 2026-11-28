import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { closePool, db } from '../server/db';
import { admins, sessions } from '../server/db/schema';
import { hashPassword } from '../server/password';

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before seeding.');
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error('ADMIN_EMAIL is not a valid email address.');
  }

  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
  }

  const passwordHash = await hashPassword(password);

  const [existing] = await db.select({ id: admins.id }).from(admins).where(eq(admins.email, email)).limit(1);

  if (existing) {
    await db.update(admins).set({ passwordHash }).where(eq(admins.id, existing.id));
    await db.delete(sessions).where(eq(sessions.adminId, existing.id));
    console.log(`Updated password for ${email} and cleared old sessions.`);
  } else {
    await db.insert(admins).values({ email, passwordHash });
    console.log(`Created admin ${email}.`);
  }

  await closePool();
}

main().catch(async (error) => {
  console.error(error);
  await closePool();
  process.exit(1);
});
