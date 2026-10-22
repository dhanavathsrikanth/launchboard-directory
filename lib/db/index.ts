import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

function connectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'DATABASE_URL is not set. Copy .env.example to .env.local and paste the pooled connection string from Neon.',
    );
  }
  return url;
}

function create() {
  const sql = neon(connectionString());
  return { sql, db: drizzle(sql, { schema }) };
}

// Reuse one client across hot reloads in development.
const globalForDb = globalThis as unknown as {
  __launchboard?: ReturnType<typeof create>;
};

const cached = globalForDb.__launchboard ?? create();
if (process.env.NODE_ENV !== 'production') globalForDb.__launchboard = cached;

/** Drizzle client — typed reads and simple writes. */
export const db = cached.db;

/**
 * Raw Neon client. Compound writes use `sql.transaction([...])`, which Neon
 * runs as a single atomic batch over HTTP (Drizzle's `db.transaction` is not
 * available with the HTTP driver).
 */
export const sql = cached.sql;

export { schema };
export * from './schema';
