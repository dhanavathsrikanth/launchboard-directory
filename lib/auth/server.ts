import { createNeonAuth } from '@neondatabase/auth/next/server';

/**
 * Managed Better Auth (Neon). One instance powers the API proxy, session
 * reads, and every server action that needs an authenticated user.
 */
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
  },
  logLevel: process.env.NODE_ENV === 'production' ? 'warn' : 'error',
});
