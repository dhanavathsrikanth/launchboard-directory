import assert from 'node:assert/strict';
const base=process.env.SEO_CHECK_URL??'http://localhost:3003';
const checks:string[]=[];const passed=checks.push.bind(checks);checks.push=(...items:string[])=>{items.forEach(item=>console.log('PASS: '+item));return passed(...items);};
async function page(path:string){try{const r=await fetch(base+path,{headers:{'user-agent':'Googlebot'},signal:AbortSignal.timeout(90000)});return {r,text:await r.text()};}catch(e){throw new Error(path+': '+(e as Error).message);}}
async function main(){
 const first=await page('/api/v1/products?limit=2');assert.equal(first.r.status,200);const catalog=JSON.parse(first.text);assert.equal(catalog.products.length,2);assert.equal(catalog.hasMore,true);assert.equal(catalog.nextOffset,2);checks.push('API pagination contract');
 const second=JSON.parse((await page('/api/v1/products?limit=2&offset=2')).text);assert.ok(!first.text.includes('pendingRevision'));assert.ok(!second.products.some((p:{id:string})=>catalog.products.some((q:{id:string})=>q.id===p.id)));checks.push('API pages are disjoint and private revision data is absent');
 const sample=JSON.parse((await page('/v1/products/scrolllaunch')).text).data;assert.equal(sample.rating,sample.reviews?sample.rating:null);assert.ok(sample.description);assert.ok(Array.isArray(sample.platforms));assert.ok(sample.updatedAt);checks.push('Shared public facts and unrated semantics');
 const html=await page('/products/scrolllaunch');assert.equal(html.r.status,200);const schemas=[...html.text.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));const app=schemas.find(s=>s['@type']==='SoftwareApplication');assert.ok(app);assert.match(app.applicationCategory,/Application$/);assert.equal(app.description,sample.description);assert.equal(app.dateModified,sample.updatedAt);if(!sample.reviews)assert.equal(app.aggregateRating,undefined);checks.push('Schema matches public facts without invented reviews');
 const plain=html.text.replace(/<script[^>]*>[\s\S]*?<\/script>/g,'');assert.ok(plain.includes('The official website provided with this approved listing'));checks.push('FAQ answers appear in initial HTML');
 const md=await page('/api/md/scrolllaunch');assert.equal(md.r.status,200);assert.ok(md.text.includes(sample.description));assert.ok(md.text.includes(sample.updatedAt));for(const platform of sample.platforms)assert.ok(md.text.includes(platform));checks.push('Markdown fact parity');
 const card=await fetch(base+'/api/product-card/scrolllaunch',{signal:AbortSignal.timeout(90000)});assert.equal(card.status,200);assert.match(card.headers.get('content-type')??'',/image\/png/);await card.arrayBuffer();checks.push('Product-specific social card resolves');
 const missing=await page('/products/not-a-real-seo-check-product');assert.equal(missing.r.status,404);assert.match(missing.text,/noindex/);checks.push('Unknown product returns actual 404 and noindex');
 const filtered=await page('/products?q=zzzz-no-seo-match');assert.match(filtered.text,/<meta name="robots" content="noindex, follow/);checks.push('Search facets are not index targets');
 const reviews=await page('/products/scrolllaunch/reviews');if(sample.reviews===0)assert.match(reviews.text,/<meta name="robots" content="noindex, follow/);checks.push('Empty review archive is not an independent index target');
 const sitemap=await page('/sitemap.xml');assert.equal(sitemap.r.status,200);if(sample.reviews===0)assert.ok(!sitemap.text.includes('/products/scrolllaunch/reviews</loc>'));assert.ok(sitemap.text.includes('/products/scrolllaunch</loc>'));checks.push('Sitemap retains products and excludes empty review archives');
 const next=await page('/products?page=2');assert.equal(next.r.status,200);assert.ok(next.text.includes('/products?page=2'));checks.push('Crawlable collection pagination');
 console.log(JSON.stringify({passed:checks.length,checks},null,2));
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
