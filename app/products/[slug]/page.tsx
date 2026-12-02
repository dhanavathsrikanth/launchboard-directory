import { after } from 'next/server';
import { headers } from 'next/headers';
import { classifyUserAgent } from '@/lib/agent-telemetry';
import { clientKeyFromHeaders, recordAgentHit } from '@/lib/agent-telemetry-db';
import { buildAttributedUrl, readUtmConfig } from '@/lib/attribution';
import { getPublicProduct } from '@/lib/public-products';
import { softwareSchema } from '@/lib/product-facts';
import { ArrowRightLeft, ArrowUp, ArrowUpRight, CalendarDays, MessageCircle, Star } from 'lucide-react';
import type { Metadata } from 'next';
import { pageMetadata, absoluteUrl, breadcrumbs, faqSchema } from '@/lib/seo';
import { StructuredData } from '@/components/StructuredData';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Icons';
import { ProductRow } from '@/components/ProductRow';
import { VoteButton } from '@/components/VoteButton';
import { getCurrentUser } from '@/lib/auth/session';
import { sql } from '@/lib/db';
import { getRelatedProducts, getReviews } from '@/lib/db/queries';
import { PRICING_LABEL, SITE, slugifyCategory } from '@/lib/site';
import { ProductExtras } from '@/components/ProductExtras';
import { hasLaunchStarted } from '@/lib/launch-policy';
import { ListingBadge } from '@/components/ListingBadge';
import { safeProductImage } from '@/lib/product-media';
import { ProductGallery } from '@/components/ProductGallery';
import styles from '@/components/ProductDetail.module.css';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table';
import { ProductShareButton } from '@/components/ProductShareButton';
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { ProductSectionNav } from '@/components/ProductSectionNav';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicProduct(slug);
  if (!data) notFound();
  const { product, extra } = data;
  const image = absoluteUrl('/api/product-card/' + product.slug);
  const title = typeof extra.seoTitle === 'string' && extra.seoTitle ? extra.seoTitle : `${product.name}: ${product.tagline}`;
  const description = typeof extra.seoDescription === 'string' && extra.seoDescription ? extra.seoDescription : `${product.tagline} Explore ${product.name}'s description, pricing model, categories and official website.`;
  return { ...pageMetadata(title, description, `/products/${product.slug}`, { image }), alternates: { canonical: absoluteUrl(`/products/${product.slug}`), types: { 'text/markdown': absoluteUrl(`/api/md/${product.slug}`) } } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  const data = await getPublicProduct(slug, user?.id);
  if (!data) notFound();
  const { product, extra, facts } = data;
  const reqHeaders = await headers();
  const ua = classifyUserAgent(reqHeaders.get('user-agent'), reqHeaders.get('accept'));
  if (ua.isAiOrMachine && !ua.isInternal) {
    const clientKey = clientKeyFromHeaders(reqHeaders);
    after(() => recordAgentHit({ productId: product.id, channel: 'html_ai_bot', family: ua.family, intent: ua.intentClass === 'crawler_index' ? 'crawler_index' : 'direct_read', clientKey }));
  }
  const scheduled = !hasLaunchStarted(product.launchWeek);
  const utm = readUtmConfig(extra);
  const heroUtmUrl = utm.utmEnabled ? buildAttributedUrl(product.website, { surface: 'product_hero', slug: product.slug, context: product.launchWeek, ...utm }) : undefined;

  const [related, reviews, commentRows, makerRows] = await Promise.all([
    getRelatedProducts(product.id, 4),
    getReviews(product.id, user?.id, 0, 2),
    sql`select count(*)::int as c from comments where product_id = ${product.id}::uuid`.catch(() => [{ c: 0 }]),
    product.makerId
      ? sql`select username from maker_profiles where user_id = ${product.makerId}::uuid and username is not null limit 1`.catch(() => [])
      : Promise.resolve([]),
  ]);
  const commentsCount = Number(commentRows[0]?.c ?? 0);
  const makerUsername = makerRows[0]?.username ? String(makerRows[0].username) : null;

  const jsonLd = softwareSchema(facts);

  const questions: [string, string][] = [
    [`What is ${product.name}?`, facts.description],
    [`What is the pricing model for ${product.name}?`, `${product.name} is listed as ${PRICING_LABEL[product.pricingType]}. Confirm the current plans, limits and prices on the official website.`],
    [`Where can I find the official ${product.name} website?`, `The official website provided with this approved listing is ${product.website}. Use the Visit website link on this page to review current product details.`],
  ];
  if (facts.audience.length) questions.push([`Who is ${product.name} for?`, facts.audience.join(', ')]);
  if (facts.platforms.length) questions.push([`Which platforms does ${product.name} support?`, facts.platforms.join(', ')]);
  if (facts.useCases.length) questions.push([`What can I use ${product.name} for?`, facts.useCases.join('; ')]);
  const list = (key: string): string[] => Array.isArray(extra[key]) ? (extra[key] as unknown[]).filter((value): value is string => typeof value === 'string' && Boolean(value.trim())) : [];
  const screenshots = facts.screenshots.filter(safeProductImage);
  const detailGroups = [
    { key: 'audience', title: 'Built for' },
    { key: 'platforms', title: 'Platforms' },
    { key: 'useCases', title: 'Use cases' },
    { key: 'tags', title: 'Tags' },
    { key: 'tech', title: 'Built with' },
    { key: 'alternatives', title: 'Alternative to' },
  ];
  const contributorInitials = product.makerName?.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  const launchWeekParts = product.launchWeek?.match(/^(\d{4})-W(\d{1,2})$/);
  const launchWeekPath = launchWeekParts ? `/week/${launchWeekParts[1]}/${Number(launchWeekParts[2])}` : null;
  const launchWeekLabel = launchWeekParts ? `Week ${Number(launchWeekParts[2])}, ${launchWeekParts[1]}` : product.launchWeek;
  const video = typeof extra.video === 'string' && /^https?:\/\//i.test(extra.video) ? extra.video : null;
  return (
    <div className={`${styles.page} product-detail-page`}>
      <StructuredData data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Products', path: '/products' }, { name: product.name, path: '/products/' + product.slug }])} />
      <StructuredData data={faqSchema(questions)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Breadcrumb className={styles.breadcrumb}><BreadcrumbList><BreadcrumbItem><BreadcrumbLink asChild><Link href="/">Home</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbLink asChild><Link href="/products">Products</Link></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbPage className={styles.breadcrumbCurrent}>{product.name}</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      <header><Card className={styles.hero}>
        <CardHeader className={styles.heroMain}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={facts.logoUrl} alt={`${product.name} logo`} width={76} height={76} className={styles.logo} />
          <div className={styles.identity}>
            {launchWeekPath && <Badge asChild variant="outline" className={styles.launchBadge}><Link href={launchWeekPath}><CalendarDays className="size-3" /><span>{scheduled ? 'Scheduled' : 'Launched'} · {launchWeekLabel}</span><ArrowUpRight className="size-3" /></Link></Badge>}
            <div className={styles.title}><h1>{product.name}</h1>{product.premiumListing && <Icon name="verified" className="h-5 w-5 text-amber-500" />}</div>
            <p className={styles.tagline}>{product.tagline}</p>
            <div className={styles.categories}><Badge variant="secondary" className={styles.pricing}>{PRICING_LABEL[product.pricingType]}</Badge>{product.categories.map((category, index) => <Badge asChild variant="outline" key={category}><Link href={`/categories/${product.categorySlugs[index]}`}>{category}</Link></Badge>)}</div>
          </div>
          <div className={styles.vote} id="launch-record"><VoteButton launchWeek={product.launchWeek} launchId={product.launchId} initial={product.upvotes} hasVoted={product.hasVoted} isAuthed={Boolean(user)} slug={product.slug} label={product.name} />{product.rank > 0 && <small>{product.rankFinalized ? 'Final' : 'Live'} Rank #{product.rank}</small>}</div>
        </CardHeader>
        <CardContent className={styles.actions}>
          <Button asChild className={styles.primary}><a href={product.website} data-product-slug={product.slug} data-track="website" data-surface="product_hero" data-context={product.launchWeek} data-utm-url={heroUtmUrl} data-utm-disabled={utm.utmEnabled ? undefined : '1'} target="_blank" rel={extra.badgeFollowed === false ? 'noopener noreferrer nofollow' : 'noopener noreferrer'} >Visit website <Icon name="external" className="h-3.5 w-3.5" /></a></Button>
          <ProductShareButton url={absoluteUrl(`/products/${product.slug}`)} name={product.name} tagline={product.tagline} />
          <Button asChild variant="outline" size="lg"><Link href={`/products/${product.slug}/reviews`}><Icon name="starOutline" className="h-4 w-4 text-amber-500" />{product.reviewCount ? 'Read reviews' : 'Write a review'}</Link></Button>
          <Button asChild variant="outline" size="lg">
            <Link href={related[0] ? `/compare/${product.slug}-vs-${related[0].slug}` : `/compare?a=${encodeURIComponent(product.slug)}`}>
              <ArrowRightLeft className="h-4 w-4 text-slate-500" />
              {related[0] ? `Compare vs ${related[0].name}` : 'Compare alternatives'}
            </Link>
          </Button>
        </CardContent>
      </Card></header>
      <section className={styles.community} aria-label="Community engagement">
        <Card className={styles.communityCard}><CardContent className={styles.communityItem}>
          <span className={`${styles.statIcon} ${styles.supportIcon}`}><ArrowUp className="size-4" /></span>
          <div className={styles.statCopy}><p className={styles.statLabel}>Community support</p><p className={styles.statValue}>{product.upvotes}<span>{product.upvotes === 1 ? 'upvote' : 'upvotes'}</span></p><p className={styles.statHint}>From the maker community</p></div>
        </CardContent></Card>
        <Link href={`/products/${product.slug}/reviews`} className={styles.communityLink}>
          <Card className={styles.communityCard}><CardContent className={styles.communityItem}>
            <span className={`${styles.statIcon} ${styles.ratingIcon}`}><Star className="size-4" /></span>
            <div className={styles.statCopy}><p className={styles.statLabel}>Community reviews</p><p className={styles.statValue}>{product.reviewCount ? product.reviewRatingAvg.toFixed(1) : 'No reviews'}{product.reviewCount > 0 && <span>/ 5</span>}</p><p className={styles.statHint}>{product.reviewCount ? `${product.reviewCount} ${product.reviewCount === 1 ? 'review' : 'reviews'} · Read reviews` : 'Be the first to review'}</p></div><ArrowUpRight className={styles.statArrow} />
          </CardContent></Card>
        </Link>
        <a href="#comments" className={styles.communityLink}>
          <Card className={styles.communityCard}><CardContent className={styles.communityItem}>
            <span className={`${styles.statIcon} ${styles.discussionIcon}`}><MessageCircle className="size-4" /></span>
            <div className={styles.statCopy}><p className={styles.statLabel}>Discussion</p><p className={styles.statValue}>{commentsCount ? `${commentsCount} ${commentsCount === 1 ? 'comment' : 'comments'}` : 'Join in'}</p><p className={styles.statHint}>{commentsCount ? 'Join the conversation' : 'Ask a question or share feedback'}</p></div><ArrowUpRight className={styles.statArrow} />
          </CardContent></Card>
        </a>
      </section>
      <ProductSectionNav screenshots={screenshots.length} comments={commentsCount} />
      {screenshots.length > 0 && <ProductGallery images={screenshots} name={product.name} />}
      <div className={styles.contentGrid}>
        <div>
          <section className={styles.section} id="about"><h2>About {product.name}</h2><p className={styles.copy}>{product.description || product.tagline}</p></section>

          {['problem', 'solution', 'unique'].some(key => typeof extra[key] === 'string' && extra[key]) && <section className={styles.section}><h2>Product overview</h2>{[['problem', 'The problem'], ['solution', 'The solution'], ['unique', 'What makes it different']].map(([key, title]) => typeof extra[key] === 'string' && extra[key] ? <div key={key} className={styles.overview}><h3>{title}</h3><p className={styles.copy}>{String(extra[key])}</p></div> : null)}</section>}
          {video && <section className={styles.section}><h2>Demo video</h2><Button asChild variant="outline"><a href={video} target="_blank" rel="noopener noreferrer">Watch {product.name} demo <Icon name="external" className="h-4 w-4" /></a></Button></section>}
          <section id="product-details" className={styles.productFacts} aria-labelledby="product-facts-title">
            <div className={styles.tableHeading}><h2 id="product-facts-title">Product details</h2><p>The essentials, all in one place.</p></div>
            <div className={styles.tableFrame}><Table className={styles.factsTable} aria-labelledby="product-facts-title">
              <TableHeader><TableRow><TableHead scope="col">Attribute</TableHead><TableHead scope="col">Details</TableHead></TableRow></TableHeader>
              <TableBody>
                <TableRow><TableHead scope="row">Pricing</TableHead><TableCell>{facts.startingPrice !== null && <span className="mr-2">From {facts.startingPrice} {facts.currency}</span>}<Badge asChild variant="secondary" className={styles.pricing}><Link href={`/products?pricing=${product.pricingType}`}>{PRICING_LABEL[product.pricingType]}</Link></Badge></TableCell></TableRow>
                {detailGroups.filter(({ key }) => list(key).length).map(({ key, title }) => <TableRow key={key}><TableHead scope="row">{title}</TableHead><TableCell><div className={styles.tableValues}>{list(key).map(value => <Link className={styles.tableValue} key={value} href={key === 'audience' || key === 'useCases' ? `/products?q=${encodeURIComponent(value)}` : `/${key === 'platforms' ? 'platform' : key}/${slugifyCategory(value)}`}>{value}</Link>)}</div></TableCell></TableRow>)}
                {product.makerName && <TableRow><TableHead scope="row">Submitted by</TableHead><TableCell><div className={styles.tableContributor}><span aria-hidden="true">{contributorInitials}</span>{makerUsername ? <Link href={`/makers/${makerUsername}`} className="font-medium text-gray-900 underline decoration-gray-300 underline-offset-4 hover:text-blue-700">{product.makerName}</Link> : <strong>{product.makerName}</strong>}<small>Community contributor</small></div></TableCell></TableRow>}
              </TableBody>
            </Table></div>
          </section>
          <section className={styles.section} id="reviews"><h2>Community reviews</h2>{reviews.length ? reviews.slice(0, 2).map(review => <article key={review.id} className={styles.review}><div><strong>{review.authorName}</strong><span className="flex text-amber-500" aria-label={`${review.rating} out of 5 stars`}>{Array.from({ length: review.rating }, (_, i) => <Icon key={i} name="star" className="h-3 w-3" />)}</span></div><p>{review.body}</p></article>) : <div className={styles.empty}><span className={styles.emptyIcon}><Icon name="starOutline" className="h-5 w-5" /></span><h3>Be the first to review {product.name}</h3><p>Used this product? Share what worked well and help others decide.</p></div>}<Link href={`/products/${product.slug}/reviews`} className={styles.reviewLink}>{product.reviewCount ? `See all ${product.reviewCount} reviews` : 'Write the first review'} <Icon name="arrowRight" className="h-3 w-3" /></Link></section>
        </div>

      </div>
      <p className="px-1 text-xs leading-relaxed text-muted-foreground">Product details supplied by the maker. Listing updated <time dateTime={facts.updatedAt}>{new Date(facts.updatedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })}</time>. Approval is a listing review, not an independent product endorsement.</p><ProductExtras id={product.id} slug={product.slug} website={product.website} />
      <section className={`${styles.section} ${styles.faq}`}><h2>Questions about {product.name}</h2><div className="space-y-3">{questions.map(([question, answer]) => <details key={question} className="rounded-md border border-border p-4"><summary className="cursor-pointer text-sm font-medium">{question}</summary><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{answer}</p></details>)}</div><div className={styles.resources}><Link href={`/api/md/${product.slug}`}>Markdown version ↗</Link><Link href="/llms.txt">llms.txt ↗</Link><Link href="/openapi.json">OpenAPI ↗</Link><Link href="/listing-policy">Listing policy ↗</Link></div></section>
      {related.length > 0 && <section className={styles.related}><h2>Discover similar products</h2><div className="overflow-hidden rounded-xl border border-gray-200 bg-white/60">{related.map((entry, index) => <ProductRow key={entry.id} product={entry} rank={index + 1} isAuthed={Boolean(user)} surface="related_rail" context={product.slug} />)}</div></section>}
      <Accordion type="single" collapsible className={styles.makerTools}><AccordionItem value="listing-tools"><AccordionTrigger>Listing badge & website tools</AccordionTrigger><AccordionContent><ListingBadge name={product.name} slug={product.slug} origin={SITE.url} website={product.website} reviewCount={product.reviewCount} /></AccordionContent></AccordionItem></Accordion>
      <div className={styles.mobileSticky} aria-label="Quick product actions">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={facts.logoUrl} alt="" width={36} height={36} className={styles.mobileStickyLogo} />
        <div className={styles.mobileStickyInfo}>
          <strong>{product.name}</strong>
          <span>{PRICING_LABEL[product.pricingType]}</span>
        </div>
        <VoteButton launchWeek={product.launchWeek} launchId={product.launchId} initial={product.upvotes} hasVoted={product.hasVoted} isAuthed={Boolean(user)} slug={product.slug} label={product.name} />
        <a
          href={product.website}
          data-product-slug={product.slug}
          data-track="website"
          data-surface="product_hero"
          data-context={product.launchWeek}
          data-utm-url={heroUtmUrl}
          data-utm-disabled={utm.utmEnabled ? undefined : '1'}
          target="_blank"
          rel={extra.badgeFollowed === false ? 'noopener noreferrer nofollow' : 'noopener noreferrer'}
          className={styles.mobileStickyVisit}
        >
          Visit <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
