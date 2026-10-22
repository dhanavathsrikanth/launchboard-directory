import { readFileSync } from 'node:fs';
import type { Config } from 'drizzle-kit';

// drizzle-kit only auto-loads `.env`; Next.js keeps secrets in `.env.local`.
try {
  for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
} catch {
  // .env.local is optional when the variables are already exported.
}

export default {
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
  verbose: true,
  strict: false,
} satisfies Config;
