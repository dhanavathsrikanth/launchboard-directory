import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/* -------------------------------------------------------------------------- */
/* Enums                                                                       */
/* -------------------------------------------------------------------------- */

export const pricingTypeEnum = pgEnum('pricing_type', [
  'free',
  'freemium',
  'paid',
  'open_source',
]);

/** A product is only visible on the public board once it is `approved`. */
export const productStatusEnum = pgEnum('product_status', [
  'draft',
  'pending',
  'approved',
  'rejected',
]);

export const reviewStatusEnum = pgEnum('review_status', ['visible', 'hidden']);

/* -------------------------------------------------------------------------- */
/* Tables                                                                      */
/* -------------------------------------------------------------------------- */

export const categories = pgTable('categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  blurb: text('blurb').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * `makerId` points at `neon_auth.user(id)` (managed by Neon Auth, so it is not
 * declared here and carries no Drizzle-level FK). The migration adds the
 * database constraint by hand — see `drizzle/0000_*.sql`.
 */
export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    tagline: text('tagline').notNull(),
    description: text('description'),
    website: text('website').notNull(),
    logoUrl: text('logo_url'),
    pricingType: pricingTypeEnum('pricing_type').notNull().default('free'),
    status: productStatusEnum('status').notNull().default('pending'),
    makerId: uuid('maker_id'),
    makerName: text('maker_name'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('products_status_idx').on(t.status),
    index('products_maker_idx').on(t.makerId),
    index('products_created_idx').on(t.createdAt),
  ],
);

export const productCategories = pgTable(
  'product_categories',
  {
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.categoryId] }),
    index('product_categories_category_idx').on(t.categoryId),
  ],
);

/**
 * A launch is the appearance of a product on one ISO week's board.
 *
 * `seedUpvotes` carries the historical count a launch shipped with (the board
 * was migrated from a static snapshot). Live totals are always
 * `seedUpvotes + count(votes)`, so the number can never drift from the rows
 * that justify it.
 */
export const launches = pgTable(
  'launches',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    year: integer('year').notNull(),
    week: integer('week').notNull(),
    seedUpvotes: integer('seed_upvotes').notNull().default(0),
    premium: boolean('premium').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('launches_product_week_idx').on(t.productId, t.year, t.week),
    index('launches_week_idx').on(t.year, t.week),
  ],
);

export const votes = pgTable(
  'votes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    launchId: uuid('launch_id')
      .notNull()
      .references(() => launches.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('votes_launch_user_idx').on(t.launchId, t.userId),
    index('votes_user_idx').on(t.userId),
  ],
);

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull(),
    authorName: text('author_name').notNull(),
    rating: integer('rating').notNull(),
    body: text('body').notNull(),
    status: reviewStatusEnum('status').notNull().default('visible'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('reviews_product_user_idx').on(t.productId, t.userId),
    index('reviews_product_idx').on(t.productId),
  ],
);

export type Category = typeof categories.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type LaunchRow = typeof launches.$inferSelect;
export type ReviewRow = typeof reviews.$inferSelect;

// Maker-owned extension data, kept separate from managed auth records.
export const makerProfiles = pgTable('maker_profiles', {
  userId: uuid('user_id').primaryKey(),
  username: text('username').unique(),
  data: jsonb('data').$type<Record<string, string>>().notNull().default({}),
  preferences: jsonb('preferences').$type<Record<string, boolean>>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const productDetails = pgTable('product_details', {
  productId: uuid('product_id').primaryKey().references(() => products.id, { onDelete: 'cascade' }),
  data: jsonb('data').$type<Record<string, unknown>>().notNull().default({}),
});

export const productEvents = pgTable('product_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  day: text('day').notNull(),
  visitor: text('visitor').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex('product_events_daily_idx').on(t.productId, t.kind, t.day, t.visitor)]);

export const comments = pgTable('comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull(),
  authorName: text('author_name').notNull(),
  body: text('body').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('comments_product_idx').on(t.productId)]);

export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  message: text('message').notNull(),
  href: text('href').notNull().default('/dashboard'),
  read: boolean('read').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('notifications_user_idx').on(t.userId)]);

export const engagementDays = pgTable('engagement_days', {
  userId: uuid('user_id').notNull(),
  day: text('day').notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);

export const subscribers = pgTable('subscribers', {
  email: text('email').primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const serviceRequests = pgTable('service_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  service: text('service').notNull(),
  website: text('website').notNull(),
  note: text('note').notNull().default(''),
  status: text('status').notNull().default('requested'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
