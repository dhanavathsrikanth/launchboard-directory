'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { auth } from '@/lib/auth/server';
import { getCurrentUser } from '@/lib/auth/session';

export type AuthState = { error: string } | null;

const credentials = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
});

function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === 'string' ? value : '';
  // Only allow same-site paths.
  return next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
}

export async function signInWithEmail(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = credentials.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check your details.' };
  }

  const { error } = await auth.signIn.email({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    if (error.code === 'NETWORK_DNS' || error.code === 'NETWORK_REFUSED') {
      return { error: 'Cannot reach the auth server. Check NEON_AUTH_BASE_URL.' };
    }
    return { error: error.message || 'Incorrect email or password.' };
  }

  redirect(safeNext(formData.get('next')));
}

const signUpInput = z.object({
  name: z.string().trim().min(1, 'Tell us what to call you.').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
});

export async function signUpWithEmail(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signUpInput.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Check your details.' };
  }

  const { error } = await auth.signUp.email({
    name: parsed.data.name,
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message || 'Could not create your account.' };
  }

  redirect(safeNext(formData.get('next')));
}

export async function signOutAction() {
  await auth.signOut();
  redirect('/');
}

/** Used by the header avatar menu. */
export async function currentUserEmail(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.email ?? null;
}
