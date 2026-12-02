/**
 * Loads `.env.local` for standalone scripts (seed, migrations).
 *
 * Next.js does this itself, so this module must never be imported from app
 * code — it exists for `tsx` entry points only.
 */
import { readFileSync } from 'node:fs';

try {
  for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
} catch {
  // .env.local is optional when the variables are already exported.
}
