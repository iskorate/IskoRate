import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { closePool, db } from './index';

async function main() {
  await db.execute(sql`create extension if not exists pg_trgm`);

  await migrate(db, { migrationsFolder: './drizzle' });

  await db.execute(
    sql`create index if not exists professors_name_trgm_idx on professors using gin (name gin_trgm_ops)`,
  );

  await closePool();
  console.log('Migrations applied.');
}

main().catch(async (error) => {
  console.error(error);
  await closePool();
  process.exit(1);
});
