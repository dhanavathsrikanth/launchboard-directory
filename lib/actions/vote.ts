'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth/session';
import { castVote } from '@/lib/db/writes';
import { recordEngagement } from '@/lib/directory-data';

export type VoteActionResult =
  | { ok: true; voted: boolean; upvotes: number }
  | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function toggleVote(launchId: string, slug?: string): Promise<VoteActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: 'AUTH_REQUIRED' };
  if (!UUID.test(launchId)) return { ok: false, error: 'That launch no longer exists.' };

  try {
    const result = await castVote(launchId, user.id);
    if(result.voted) await recordEngagement(user.id);
    revalidatePath('/');
    revalidatePath('/products');
    if (slug) revalidatePath(`/products/${slug}`);
    return { ok: true, ...result };
  } catch {
    return { ok: false, error: 'Could not save your vote. Try again.' };
  }
}
