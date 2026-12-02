import {
  type AnyPgColumn,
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
  'changes_requested',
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
    finalRank: integer('final_rank'),
    finalUpvotes: integer('final_upvotes'),
    finalizedAt: timestamp('finalized_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('launches_product_week_idx').on(t.productId, t.year, t.week),
    index('launches_week_idx').on(t.year, t.week),
    index('launches_week_finalized_idx').on(t.year, t.week, t.finalizedAt),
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
  parentId: uuid('parent_id').references((): AnyPgColumn => comments.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('comments_product_idx').on(t.productId), index('comments_parent_idx').on(t.parentId)]);

export const commentImages = pgTable('comment_images', {
  id: uuid('id').primaryKey().defaultRandom(),
  commentId: uuid('comment_id').notNull().references(() => comments.id, { onDelete: 'cascade' }),
  data: text('data').notNull(),
  alt: text('alt').notNull().default(''),
  position: integer('position').notNull().default(0),
}, (t) => [index('comment_images_comment_idx').on(t.commentId)]);

export const commentLikes = pgTable('comment_likes', {
  commentId: uuid('comment_id').notNull().references(() => comments.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull(),
}, (t) => [primaryKey({ columns: [t.commentId, t.userId] })]);

export const commentViews = pgTable('comment_views', {
  commentId: uuid('comment_id').notNull().references(() => comments.id, { onDelete: 'cascade' }),
  visitor: text('visitor').notNull(),
  day: text('day').notNull(),
}, (t) => [primaryKey({ columns: [t.commentId, t.visitor, t.day] })]);

export const notifications = pgTable('notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull(),
  message: text('message').notNull(),
  href: text('href').notNull().default('/dashboard'),
  read: boolean('read').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index('notifications_user_idx').on(t.userId)]);

/** Transactional mail is committed alongside the review; workers claim rows with a lease. */
export const emailOutbox = pgTable('email_outbox', {
  id: uuid('id').primaryKey().defaultRandom(),
  recipient: text('recipient').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  sender: text('sender'),
  status: text('status').notNull().default('pending'),
  attempts: integer('attempts').notNull().default(0),
  nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
  firstAttemptAt: timestamp('first_attempt_at', { withTimezone: true }),
  leaseId: uuid('lease_id'),
  lastError: text('last_error'),
  providerId: text('provider_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  sentAt: timestamp('sent_at', { withTimezone: true }),
}, t => [index('email_outbox_due_idx').on(t.status, t.nextAttemptAt)]);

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
  productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
  service: text('service').notNull(),
  website: text('website').notNull(),
  note: text('note').notNull().default(''),
  status: text('status').notNull().default('requested'),
  targetCount: integer('target_count').notNull().default(0),
  adminSummary: text('admin_summary').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const directorySubmissions = pgTable(
  'directory_submissions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    requestId: uuid('request_id').references(() => serviceRequests.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'cascade' }),
    directorySlug: text('directory_slug'),
    directoryName: text('directory_name').notNull(),
    directoryUrl: text('directory_url').notNull(),
    referenceDr: integer('reference_dr'),
    status: text('status').notNull().default('queued'),
    liveUrl: text('live_url'),
    linkFound: boolean('link_found'),
    linkFollowed: boolean('link_followed'),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    note: text('note').notNull().default(''),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('directory_submissions_user_idx').on(t.userId, t.requestId),
    index('directory_submissions_request_idx').on(t.requestId),
  ],
);

export const productAgentDaily = pgTable(
  'product_agent_daily',
  {
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    channel: text('channel').notNull(),
    agentFamily: text('agent_family').notNull(),
    intent: text('intent').notNull(),
    hits: integer('hits').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.day, t.channel, t.agentFamily, t.intent] }),
    index('product_agent_daily_day_idx').on(t.day),
  ],
);

export const productAgentQueries = pgTable(
  'product_agent_queries',
  {
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    channel: text('channel').notNull(),
    queryNorm: text('query_norm').notNull(),
    hits: integer('hits').notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.day, t.channel, t.queryNorm] }),
    index('product_agent_queries_product_day_idx').on(t.productId, t.day),
  ],
);

export const productReadinessAudits = pgTable('product_readiness_audits', {
  productId: uuid('product_id')
    .primaryKey()
    .references(() => products.id, { onDelete: 'cascade' }),
  listingScore: integer('listing_score').notNull(),
  onsiteScore: integer('onsite_score').notNull().default(0),
  totalScore: integer('total_score').notNull(),
  breakdown: jsonb('breakdown').$type<Record<string, unknown>>().notNull().default({}),
  onsiteChecks: jsonb('onsite_checks').$type<Record<string, unknown>>().notNull().default({}),
  auditedAt: timestamp('audited_at', { withTimezone: true }).notNull().defaultNow(),
});

export const productSurfaceDaily = pgTable(
  'product_surface_daily',
  {
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    kind: text('kind').notNull(),
    surface: text('surface').notNull(),
    context: text('context').notNull().default(''),
    hits: integer('hits').notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.day, t.kind, t.surface, t.context] }),
    index('product_surface_daily_product_day_idx').on(t.productId, t.day),
  ],
);

export const productCompareDaily = pgTable(
  'product_compare_daily',
  {
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    rivalId: uuid('rival_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    day: text('day').notNull(),
    views: integer('views').notNull().default(0),
    clicks: integer('clicks').notNull().default(0),
    rivalClicks: integer('rival_clicks').notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.rivalId, t.day] }),
    index('product_compare_daily_product_day_idx').on(t.productId, t.day),
  ],
);

export const makerWebhooks = pgTable(
  'maker_webhooks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull(),
    label: text('label').notNull().default('Primary webhook'),
    url: text('url').notNull(),
    kind: text('kind').notNull().default('json'),
    secret: text('secret').notNull(),
    events: jsonb('events').$type<string[]>().notNull().default([]),
    enabled: boolean('enabled').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('maker_webhooks_user_idx').on(t.userId)],
);

export const webhookOutbox = pgTable(
  'webhook_outbox',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    webhookId: uuid('webhook_id')
      .notNull()
      .references(() => makerWebhooks.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    status: text('status').notNull().default('pending'),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull().defaultNow(),
    leaseId: uuid('lease_id'),
    responseStatus: integer('response_status'),
    latencyMs: integer('latency_ms'),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    sentAt: timestamp('sent_at', { withTimezone: true }),
  },
  (t) => [
    index('webhook_outbox_due_idx').on(t.status, t.nextAttemptAt),
    index('webhook_outbox_webhook_idx').on(t.webhookId, t.createdAt),
  ],
);

export const makerDigestLog = pgTable(
  'maker_digest_log',
  {
    userId: uuid('user_id').notNull(),
    weekKey: text('week_key').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.weekKey] })],
);

export const makerEventDedup = pgTable('maker_event_dedup', {
  eventKey: text('event_key').primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
