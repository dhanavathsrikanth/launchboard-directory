import { cache } from 'react';
import { auth } from './server';

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string | null;
};

/** Admins are granted by role on the auth user, or by email allowlist. */
function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdmin(user: SessionUser | null | undefined): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return adminEmails().includes(user.email.toLowerCase());
}

/**
 * Cached per request, so a page that renders the header and a server action can
 * both ask for the session without extra round trips.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  try {
    const { data } = await auth.getSession();
    const user = data?.user;
    if (!user?.id) return null;

    const record = user as unknown as Record<string, unknown>;
    return {
      id: String(user.id),
      name: typeof user.name === 'string' && user.name.length > 0 ? user.name : user.email,
      email: String(user.email),
      image: typeof user.image === 'string' ? user.image : null,
      role: typeof record.role === 'string' ? record.role : null,
    };
  } catch {
    // A broken auth upstream should not take the whole page down; treat it as
    // signed out and let the auth pages surface the real error.
    return null;
  }
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error('UNAUTHENTICATED');
  return user;
}
