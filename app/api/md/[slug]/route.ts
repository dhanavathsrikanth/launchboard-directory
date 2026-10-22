import {posts} from '@/lib/resources';
import {absoluteUrl} from '@/lib/seo';
import { getProductBySlug, getReviews } from '@/lib/db/queries';
import { PRICING_LABEL, SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

/**
 * Markdown twin of a product page — the machine-readable representation
 * agents fetch instead of scraping the HTML.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if(slug.startsWith('blog--')){const post=posts.find(p=>p.slug===slug.slice(6));if(!post)return new Response('Not found',{status:404});const canonical=absoluteUrl('/blog/'+post.slug);const text=['# '+post.title,'','> '+post.description,'','Canonical: '+canonical,...(post.updated?['Updated: '+post.updated]:[]),'',post.answer??'',...post.sections.flatMap(([h,p])=>['','## '+h,'',p]),...(post.faqs??[]).flatMap(([q,a])=>['','## '+q,'',a]),'',...(post.related??[]).map(r=>'- ['+r.label+']('+absoluteUrl(r.href)+')')].join('\n');return new Response(text,{headers:{'content-type':'text/markdown; charset=utf-8','link':'<'+canonical+'>; rel="canonical"','x-robots-tag':'index, follow','cache-control':'public, max-age=0, s-maxage=300'}});}
  const product = await getProductBySlug(slug);

  if (!product) {
    return new Response('# Not found\n\nNo product with that slug exists.', {
      status: 404,
      headers: { 'content-type': 'text/markdown; charset=utf-8' },
    });
  }

  const reviews = await getReviews(product.id);

  const lines = [
    `# ${product.name}`,
    '',
    `> ${product.tagline}`,
    '',
    `- Website: ${product.website}`,
    `- Upvotes: ${product.upvotes}`,
    `- Reviews: ${product.reviewCount}`,
    `- Rating: ${product.reviewCount > 0 ? product.reviewRatingAvg.toFixed(1) : 'n/a'}`,
    `- Pricing: ${PRICING_LABEL[product.pricingType]}`,
    `- Categories: ${product.categories.join(', ') || 'none'}`,
    `- Launch week: ${product.launchWeek || 'unlaunched'}`,
    `- Rank: ${product.rank}`,
    `- Canonical: ${SITE.url}/products/${product.slug}`,
    '',
    '## About',
    '',
    product.description ?? `${product.name} is ${product.tagline.replace(/\.$/, '')}.`,
    '',
  ];

  if (reviews.length > 0) {
    lines.push('## Reviews', '');
    for (const review of reviews) {
      lines.push(`### ${review.rating}/5 — ${review.authorName}`, '', review.body, '');
    }
  }

  lines.push(
    '## Links',
    '',
    `- Product page: ${SITE.url}/products/${product.slug}`,
    `- Reviews: ${SITE.url}/products/${product.slug}/reviews`,
    `- Board: ${SITE.url}/`,
    '',
  );

  return new Response(lines.join('\n'), {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'link': '<'+absoluteUrl('/products/'+product.slug)+'>; rel="canonical"',
      'x-robots-tag': 'index, follow',
      'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
    },
  });
}
