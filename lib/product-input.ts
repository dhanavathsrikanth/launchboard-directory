import {z} from 'zod';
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

export const productInput = z.object({
  name: z.string().trim().min(2, 'Product name is too short.').max(80),
  tagline: z.string().trim().min(10, 'Give us a tagline of at least 10 characters.').max(140),
  description: z.string().trim().max(2000).optional().default(''),
  website: httpUrl,
  logoUrl: z.union([httpUrl, z.literal('')]).optional().default(''),
  pricingType: z.enum(pricingValues),
  categoryIds: z.array(z.string().uuid()).min(1, 'Pick at least one category.'),
});

export const draftInput=productInput.extend({tagline:z.string().max(140),website:z.union([httpUrl,z.literal('')]),categoryIds:z.array(z.string().uuid())});

