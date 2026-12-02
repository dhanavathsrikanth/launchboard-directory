import { z } from 'zod';
import { safeProductImage } from './product-media';
import { mentionedHandles, type DiscussionPerson } from './discussion-mentions';

export const DISCUSSION_IMAGE_LIMIT = 4;
export const discussionInput = z.object({
  productId: z.uuid(),
  parentId: z.uuid().nullable(),
  replyToId: z.uuid().nullish(),
  body: z.string().trim().max(2000, 'Keep your post under 2,000 characters.'),
  images: z.array(z.object({
    data: z.string().refine(value => value.startsWith('data:image/') && safeProductImage(value), 'Choose a PNG, JPEG or WebP image.'),
    alt: z.string().trim().max(200, 'Keep image descriptions under 200 characters.'),
  })).max(DISCUSSION_IMAGE_LIMIT, 'Attach up to four images.'),
}).refine(value => !value.replyToId || Boolean(value.parentId), 'Choose a conversation to reply to.')
  .refine(value => value.body.length > 0 || value.images.length > 0, 'Write something or attach an image.')
  .refine(value => !/https?:\/\/|www\./i.test(value.body), 'Keep links out of the discussion.')
  .refine(value => mentionedHandles(value.body).length <= 10, 'Mention up to 10 people per post.');

export type DiscussionImage = { id: string; alt: string };
export type DiscussionPost = {
  id: string; userId: string; author: string; body: string; parentId: string | null;
  createdAt: string; likes: number; liked: boolean; views: number; replies: number;
  images: DiscussionImage[];
  authorHandle: string | null; mentions: DiscussionPerson[];
  isMaker?: boolean;
  isPinned?: boolean;
};
export type DiscussionData = {
  posts: DiscussionPost[]; replies: DiscussionPost[]; hasMore: boolean;
  totals: { posts: number; replies: number; participants: number; likes: number; views: number };
};
