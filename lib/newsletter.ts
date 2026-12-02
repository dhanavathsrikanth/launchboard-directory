import { createHmac, timingSafeEqual } from 'node:crypto';
import type { BoardProduct } from './db/queries';

async function getSql() {
  const { sql } = await import('./db');
  return sql;
}

export type NewsletterFrequency = 'weekly' | 'daily';

export interface NewsletterProduct {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  pricingType: string;
  upvotes: number;
  reviewCount: number;
  reviewRatingAvg: number;
  makerName: string | null;
  categories: string[];
  website: string;
}

export interface CuratedDigest {
  title: string;
  subtitle: string;
  frequency: NewsletterFrequency;
  periodLabel: string;
  products: NewsletterProduct[];
  spotlight: NewsletterProduct | null;
  siteUrl: string;
}

function getSecret(): string {
  return process.env.NEON_AUTH_COOKIE_SECRET || process.env.REVIEW_EMAIL_JOB_SECRET || 'launchboard-newsletter-secret-key-32';
}

export function generateUnsubscribeToken(email: string): string {
  return createHmac('sha256', getSecret()).update(email.toLowerCase().trim()).digest('hex');
}

export function verifyUnsubscribeToken(email: string, token: string): boolean {
  if (!email || !token) return false;
  const expected = generateUnsubscribeToken(email);
  try {
    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Curates top launches for the newsletter.
 * Daily fetches the top launches created or active in the last 24h.
 * Weekly fetches the top launches for the current or previous ISO week.
 */
export async function getCuratedDigest(frequency: NewsletterFrequency = 'weekly'): Promise<CuratedDigest> {
  const sql = await getSql();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://launchboard.dev').replace(/\/+$/, '');
  
  const days = frequency === 'daily' ? 1 : 7;
  const rows = await sql`
    select 
      p.id, p.name, p.slug, p.tagline, p.pricing_type, p.website, p.maker_name,
      coalesce((select sum(seed_upvotes)::int from launches l where l.product_id = p.id), 0) +
      coalesce((select count(*)::int from votes v join launches l on l.id = v.launch_id where l.product_id = p.id), 0) as upvotes,
      (select count(*)::int from reviews r where r.product_id = p.id and r.status = 'visible') as review_count,
      coalesce((select avg(r.rating)::float from reviews r where r.product_id = p.id and r.status = 'visible'), 0) as review_rating_avg,
      coalesce((select array_agg(c.name) from product_categories pc join categories c on c.id = pc.category_id where pc.product_id = p.id), '{}'::text[]) as categories
    from products p
    where p.status = 'approved'
      and (p.created_at >= now() - (${days} * interval '1 day') or exists (
        select 1 from launches l where l.product_id = p.id and l.created_at >= now() - (${days} * interval '1 day')
      ))
    order by upvotes desc, review_count desc, p.created_at desc
    limit 10
  `;

  // Fallback to top approved products if period is quiet
  let productsList = rows;
  if (!productsList.length) {
    productsList = await sql`
      select 
        p.id, p.name, p.slug, p.tagline, p.pricing_type, p.website, p.maker_name,
        coalesce((select sum(seed_upvotes)::int from launches l where l.product_id = p.id), 0) +
        coalesce((select count(*)::int from votes v join launches l on l.id = v.launch_id where l.product_id = p.id), 0) as upvotes,
        (select count(*)::int from reviews r where r.product_id = p.id and r.status = 'visible') as review_count,
        coalesce((select avg(r.rating)::float from reviews r where r.product_id = p.id and r.status = 'visible'), 0) as review_rating_avg,
        coalesce((select array_agg(c.name) from product_categories pc join categories c on c.id = pc.category_id where pc.product_id = p.id), '{}'::text[]) as categories
      from products p
      where p.status = 'approved'
      order by upvotes desc, p.created_at desc
      limit 6
    `;
  }

  const products: NewsletterProduct[] = productsList.map(r => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    tagline: String(r.tagline),
    pricingType: String(r.pricing_type),
    upvotes: Number(r.upvotes),
    reviewCount: Number(r.review_count),
    reviewRatingAvg: Number(r.review_rating_avg),
    makerName: r.maker_name ? String(r.maker_name) : null,
    categories: (r.categories as string[]) || [],
    website: String(r.website),
  }));

  const spotlight = products.length > 0 ? products[0] : null;
  const remaining = products.length > 1 ? products.slice(1, 6) : products;

  const now = new Date();
  const periodLabel = frequency === 'daily'
    ? now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : `Week of ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

  const title = frequency === 'daily'
    ? `Launchboard Daily Drop · ${periodLabel}`
    : `Launchboard Weekly Digest · ${periodLabel}`;

  const subtitle = frequency === 'daily'
    ? 'Today’s top trending indie launches and maker products.'
    : 'The most popular indie software, tools, and launches from this week.';

  return {
    title,
    subtitle,
    frequency,
    periodLabel,
    products: remaining,
    spotlight,
    siteUrl,
  };
}

/**
 * Builds responsive, clean HTML email template.
 */
export function buildNewsletterHtml(digest: CuratedDigest, recipientEmail: string): string {
  const token = generateUnsubscribeToken(recipientEmail);
  const unsubscribeUrl = `${digest.siteUrl}/newsletter/unsubscribe?email=${encodeURIComponent(recipientEmail)}&token=${token}`;
  const webViewUrl = `${digest.siteUrl}/newsletter`;

  const spotlightSection = digest.spotlight ? `
    <div style="background:#f4f7fb; border:1px solid #dbe3ee; border-radius:12px; padding:24px; margin-bottom:28px;">
      <span style="display:inline-block; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:1px; color:#245adc; background:#e8f0fe; padding:4px 8px; border-radius:4px; margin-bottom:12px;">★ Featured Spotlight</span>
      <h2 style="margin:0 0 8px 0; font-size:20px; font-weight:700; color:#17212f;">
        <a href="${digest.siteUrl}/products/${digest.spotlight.slug}?utm_source=newsletter&utm_medium=email&utm_campaign=digest" style="color:#17212f; text-decoration:none;">${digest.spotlight.name}</a>
      </h2>
      <p style="margin:0 0 14px 0; font-size:14px; line-height:1.6; color:#475569;">${digest.spotlight.tagline}</p>
      <div style="display:flex; align-items:center; gap:12px; font-size:12px; color:#64748b;">
        <span style="font-weight:600; color:#0f172a;">▲ ${digest.spotlight.upvotes} upvotes</span>
        <span>•</span>
        <span style="text-transform:capitalize;">${digest.spotlight.pricingType}</span>
        ${digest.spotlight.makerName ? `<span>•</span><span>By ${digest.spotlight.makerName}</span>` : ''}
      </div>
      <div style="margin-top:16px;">
        <a href="${digest.siteUrl}/products/${digest.spotlight.slug}?utm_source=newsletter&utm_medium=email&utm_campaign=digest" style="display:inline-block; background:#245adc; color:#ffffff; font-size:13px; font-weight:600; text-decoration:none; padding:8px 16px; border-radius:6px;">View on Launchboard →</a>
      </div>
    </div>
  ` : '';

  const productRows = digest.products.map((p, idx) => `
    <tr style="border-bottom:1px solid #edf2f7;">
      <td style="padding:16px 0; vertical-align:top;">
        <div style="display:flex; align-items:flex-start; gap:12px;">
          <span style="display:inline-block; width:24px; font-size:14px; font-weight:700; color:#94a3b8; text-align:center;">#${idx + 2}</span>
          <div>
            <a href="${digest.siteUrl}/products/${p.slug}?utm_source=newsletter&utm_medium=email&utm_campaign=digest" style="font-size:15px; font-weight:600; color:#0f172a; text-decoration:none;">${p.name}</a>
            <p style="margin:4px 0 6px 0; font-size:13px; line-height:1.5; color:#475569;">${p.tagline}</p>
            <div style="font-size:11px; color:#64748b;">
              <span style="font-weight:600; color:#245adc;">▲ ${p.upvotes}</span>
              ${p.categories.length ? `<span style="margin:0 6px;">·</span><span>${p.categories.slice(0, 2).join(', ')}</span>` : ''}
              <span style="margin:0 6px;">·</span>
              <span style="text-transform:capitalize;">${p.pricingType}</span>
            </div>
          </div>
        </div>
      </td>
    </tr>
  `).join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${digest.title}</title>
</head>
<body style="margin:0; padding:0; background-color:#f8fafc; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color:#1e293b;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#f8fafc; padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:580px; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; overflow:hidden; text-align:left;">
          <!-- Header -->
          <tr>
            <td style="padding:28px 28px 20px 28px; border-bottom:1px solid #f1f5f9;">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <a href="${digest.siteUrl}" style="font-size:18px; font-weight:700; color:#0f172a; text-decoration:none; letter-spacing:-0.5px;">Launchboard</a>
                <a href="${webViewUrl}" style="font-size:11px; color:#64748b; text-decoration:underline;">Read in browser</a>
              </div>
              <h1 style="margin:20px 0 6px 0; font-size:22px; font-weight:750; color:#0f172a; letter-spacing:-0.6px;">${digest.title}</h1>
              <p style="margin:0; font-size:14px; color:#64748b; line-height:1.5;">${digest.subtitle}</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:28px;">
              ${spotlightSection}
              
              <h3 style="margin:0 0 12px 0; font-size:14px; font-weight:700; text-transform:uppercase; letter-spacing:0.8px; color:#64748b;">Top Launches</h3>
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
                ${productRows}
              </table>

              <div style="margin-top:28px; text-align:center;">
                <a href="${digest.siteUrl}/products" style="display:inline-block; font-size:13px; font-weight:600; color:#245adc; text-decoration:none;">Browse all products on Launchboard →</a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 28px; background:#f8fafc; border-top:1px solid #e2e8f0; font-size:12px; color:#94a3b8; line-height:1.6;">
              <p style="margin:0 0 8px 0;">You received this email because you subscribed to Launchboard updates.</p>
              <p style="margin:0;">
                <a href="${digest.siteUrl}" style="color:#64748b; text-decoration:none;">Launchboard</a> · 
                <a href="${digest.siteUrl}/privacy" style="color:#64748b; text-decoration:none;">Privacy</a> · 
                <a href="${unsubscribeUrl}" style="color:#64748b; text-decoration:underline;">Unsubscribe</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Builds clean plain-text email fallback.
 */
export function buildNewsletterText(digest: CuratedDigest, recipientEmail: string): string {
  const token = generateUnsubscribeToken(recipientEmail);
  const unsubscribeUrl = `${digest.siteUrl}/newsletter/unsubscribe?email=${encodeURIComponent(recipientEmail)}&token=${token}`;

  let out = `${digest.title.toUpperCase()}\n${digest.subtitle}\n\n`;

  if (digest.spotlight) {
    out += `★ FEATURED SPOTLIGHT\n`;
    out += `${digest.spotlight.name}: ${digest.spotlight.tagline}\n`;
    out += `▲ ${digest.spotlight.upvotes} upvotes · ${digest.spotlight.pricingType}\n`;
    out += `Link: ${digest.siteUrl}/products/${digest.spotlight.slug}?utm_source=newsletter&utm_medium=email\n\n`;
  }

  out += `TOP LAUNCHES:\n------------------------\n`;
  digest.products.forEach((p, idx) => {
    out += `#${idx + 2} ${p.name} (▲ ${p.upvotes})\n`;
    out += `${p.tagline}\n`;
    out += `${digest.siteUrl}/products/${p.slug}?utm_source=newsletter&utm_medium=email\n\n`;
  });

  out += `Browse all launches: ${digest.siteUrl}/products\n\n`;
  out += `To unsubscribe, visit: ${unsubscribeUrl}\n`;

  return out;
}

/**
 * Enqueues newsletter digest emails to active subscribers in email_outbox.
 */
export async function enqueueNewsletterBroadcast(frequency: NewsletterFrequency = 'weekly', testEmail?: string): Promise<{ enqueued: number; error?: string }> {
  try {
    const sql = await getSql();
    const digest = await getCuratedDigest(frequency);
    const sender = process.env.EMAIL_FROM || 'Launchboard <newsletter@launchboard.dev>';
    
    if (testEmail) {
      const html = buildNewsletterHtml(digest, testEmail);
      const text = buildNewsletterText(digest, testEmail);
      const id = crypto.randomUUID();
      await sql`
        insert into email_outbox (id, recipient, sender, subject, body, status, created_at)
        values (${id}::uuid, ${testEmail}, ${sender}, ${digest.title}, ${text}, 'pending', now())
      `;
      return { enqueued: 1 };
    }

    // Pull subscribers. Works with existing table schema or extended schema.
    const subscribers = await sql`
      select email from subscribers order by created_at desc
    `;

    if (!subscribers.length) {
      return { enqueued: 0 };
    }

    const todayStr = new Date().toISOString().slice(0, 10);
    let count = 0;

    for (const sub of subscribers) {
      const recipient = String(sub.email).trim().toLowerCase();
      if (!recipient || !recipient.includes('@')) continue;

      const text = buildNewsletterText(digest, recipient);
      const id = crypto.randomUUID();

      // Check if already sent today to avoid double dispatch
      const existing = await sql`
        select id from email_outbox 
        where recipient = ${recipient} 
          and subject = ${digest.title}
          and created_at >= now() - interval '18 hours'
        limit 1
      `;
      if (existing.length) continue;

      await sql`
        insert into email_outbox (id, recipient, sender, subject, body, status, created_at)
        values (${id}::uuid, ${recipient}, ${sender}, ${digest.title}, ${text}, 'pending', now())
      `;
      count++;
    }

    return { enqueued: count };
  } catch (err) {
    return { enqueued: 0, error: (err as Error).message };
  }
}
