import { neon } from '@neondatabase/serverless';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzleNode, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

type GlobalFlags = typeof globalThis & {
  __ISKORATE_DATABASE_URL?: string;
  __ISKORATE_DB_DRIVER?: 'neon-http';
};

type Database = NodePgDatabase<typeof schema>;

let pool: Pool | null = null;
let database: Database | null = null;

function connectionString() {
  const value =
    (globalThis as GlobalFlags).__ISKORATE_DATABASE_URL ?? process.env.DATABASE_URL;

  if (!value) {
    throw new Error('DATABASE_URL is required. Copy .env.example to .env first.');
  }

  return value;
}

function createDatabase(): Database {
  const url = connectionString();

  // Cloudflare Workers cannot keep a node-postgres pool alive across requests.
  // The Neon HTTP driver is used there instead. Local Node scripts and the
  // Express dev server keep using node-postgres.
  if ((globalThis as GlobalFlags).__ISKORATE_DB_DRIVER === 'neon-http') {
    return drizzleNeon(neon(url), { schema }) as unknown as Database;
  }

  pool = new Pool({ connectionString: url });
  return drizzleNode(pool, { schema });
}

export function getDb() {
  if (!database) {
    database = createDatabase();
  }
  return database;
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
  database = null;
}

// Lazy proxy so importing routes never opens a database connection. The
// Cloudflare Worker connects on the first request; Node scripts connect when
// the first query runs.
export const db = new Proxy({} as Database, {
  get(_target, property) {
    const instance = getDb();
    const value = Reflect.get(instance, property, instance);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});
