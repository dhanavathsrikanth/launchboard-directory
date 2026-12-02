import {z} from 'zod';
import {safeProductImage, MAX_IMAGE_LENGTH} from './product-media';
const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => {
    try {
      const url = new URL(value);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Enter a full URL starting with https://');

const pricingValues = ['free', 'freemium', 'paid', 'open_source'] as const;

export function normalizeProductWebsite(value: string): string {
  const trimmed = value.trim();
  return /^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(?::\d+)?(?:[/?#]|$)/i.test(trimmed) ? `https://${trimmed}` : trimmed;
}

export const productInput = z.object({
  name: z.string().trim().min(2, 'Product name is too short.').max(80),
  tagline: z.string().trim().min(1, 'Add a tagline.').max(80,'Keep your tagline under 81 characters.'),
  description: z.string().trim().max(2000).optional().default(''),
  website: httpUrl,
  logoUrl: z.string().min(1,'Add a product logo.').max(MAX_IMAGE_LENGTH).refine(safeProductImage, 'Choose a valid logo image.'),
  pricingType: z.enum(pricingValues),
  categoryIds: z.array(z.string().uuid()).max(3,'Choose up to 3 categories.').default([]),
});

export const draftInput=productInput.extend({description:z.string().trim().max(2000).optional().default(''),tagline:z.string().max(80),website:z.union([httpUrl,z.literal('')]),categoryIds:z.array(z.string().uuid()).max(3),logoUrl:z.string().max(MAX_IMAGE_LENGTH).refine(value=>!value||safeProductImage(value),'Choose a valid logo image.').optional().default('')});

