import { after } from 'next/server';
import {getPublicProduct} from '@/lib/public-products';
import {productMarkdown} from '@/lib/product-facts';
import { classifyMachineEndpoint } from '@/lib/agent-telemetry';
import { clientKeyFromHeaders, recordAgentHit } from '@/lib/agent-telemetry-db';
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
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if(slug.startsWith('blog--')){const post=posts.find(p=>p.slug===slug.slice(6));if(!post)return new Response('Not found',{status:404});const canonical=absoluteUrl('/blog/'+post.slug);const text=['# '+post.title,'','> '+post.description,'','Canonical: '+canonical,...(post.updated?['Updated: '+post.updated]:[]),'',post.answer??'',...post.sections.flatMap(([h,p])=>['','## '+h,'',p]),...(post.faqs??[]).flatMap(([q,a])=>['','## '+q,'',a]),'',...(post.related??[]).map(r=>'- ['+r.label+']('+absoluteUrl(r.href)+')')].join('\n');return new Response(text,{headers:{'content-type':'text/markdown; charset=utf-8','link':'<'+canonical+'>; rel="canonical"','x-robots-tag':SITE.indexable?'index, follow':'noindex, follow','cache-control':'public, max-age=0, s-maxage=300'}});}
  const data=await getPublicProduct(slug);
  const product=data?.product;

  if (!product) {
    return new Response('# Not found\n\nNo product with that slug exists.', {
      status: 404,
      headers: { 'content-type': 'text/markdown; charset=utf-8' },
    });
  }

  const reviews=await getReviews(product.id,undefined,0,20);
  const cls=classifyMachineEndpoint('markdown',request.headers.get('user-agent'),request.headers.get('accept'));
  if(!cls.skip){
    const clientKey=clientKeyFromHeaders(request.headers);
    after(()=>recordAgentHit({productId:product.id,channel:'markdown',family:cls.family,intent:cls.intentClass==='crawler_index'?'crawler_index':'direct_read',clientKey}));
  }
  const text=productMarkdown(data!.facts)+(reviews.length?'\n## Community reviews\n\n'+reviews.map(r=>`### ${r.rating}/5 — ${r.authorName}\n\n${r.body}\n`).join('\n')+`\n[Read all reviews](${data!.facts.url}/reviews)\n`:'');
  return new Response(text, {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      'link': '<'+absoluteUrl('/products/'+product.slug)+'>; rel="canonical"',
      'x-robots-tag': SITE.indexable?'index, follow':'noindex, follow',
      'cache-control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300',
    },
  });
}
