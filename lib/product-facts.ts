import type {ProductDetail} from './db/queries';
import {absoluteUrl} from './seo';
import {PRICING_LABEL} from './site';

export function productList(extra:Record<string,unknown>,key:string):string[]{return Array.isArray(extra[key])?(extra[key] as unknown[]).filter((v):v is string=>typeof v==='string'&&Boolean(v.trim())).map(v=>v.trim()):[];}
export function productFacts(product:ProductDetail,extra:Record<string,unknown>){
 const description=product.description?.trim()||product.tagline;
 const price=product.pricingType==='free'?0:typeof extra.startingPrice==='number'&&Number.isFinite(extra.startingPrice)&&extra.startingPrice>=0?extra.startingPrice:null;
 return {id:product.id,slug:product.slug,name:product.name,tagline:product.tagline,description,url:absoluteUrl('/products/'+product.slug),website:product.website,
  logoUrl:product.logoUrl.startsWith('data:')?absoluteUrl('/api/product-logo/'+product.slug):absoluteUrl(product.logoUrl),
  premium:product.premiumListing,pricing:product.pricingType,pricingLabel:PRICING_LABEL[product.pricingType],startingPrice:price,currency:price!==null?(typeof extra.currency==='string'&&/^[A-Z]{3}$/.test(extra.currency)?extra.currency:'USD'):null,
  categories:product.categories,platforms:productList(extra,'platforms'),audience:productList(extra,'audience'),useCases:productList(extra,'useCases'),tags:productList(extra,'tags'),tech:productList(extra,'tech'),alternatives:productList(extra,'alternatives'),
  problem:typeof extra.problem==='string'?extra.problem:'',solution:typeof extra.solution==='string'?extra.solution:'',differentiator:typeof extra.unique==='string'?extra.unique:'',
  screenshots:productList(extra,'screenshots').map((src,i)=>src.startsWith('data:')?absoluteUrl(`/api/product-media/${product.slug}/${i}`):src),
  reviews:product.reviewCount,rating:product.reviewCount?Number(product.reviewRatingAvg.toFixed(2)):null,upvotes:product.upvotes,launchWeek:product.launchWeek,
  publishedAt:(product.publishedAt??product.createdAt).toISOString(),updatedAt:product.updatedAt?.toISOString()??product.createdAt.toISOString(),maker:product.makerName,
  source:'Maker-provided product information; listing approved by Launchboard.',markdown:absoluteUrl('/api/md/'+product.slug)};
}
export type PublicProductFacts=ReturnType<typeof productFacts>;
export function softwareCategory(categories:string[]){const value=categories.join(' ').toLowerCase();return /dev|code|programming/.test(value)?'DeveloperApplication':/design|graphics/.test(value)?'DesignApplication':/education|learning/.test(value)?'EducationalApplication':/finance|accounting/.test(value)?'FinanceApplication':/security/.test(value)?'SecurityApplication':/game/.test(value)?'GameApplication':'BusinessApplication';}
export function softwareSchema(facts:PublicProductFacts){return {'@context':'https://schema.org','@type':'SoftwareApplication','@id':facts.url+'#software',mainEntityOfPage:facts.url,sameAs:facts.website,name:facts.name,description:facts.description,url:facts.url,image:facts.logoUrl,
 applicationCategory:softwareCategory(facts.categories),operatingSystem:facts.platforms.length?facts.platforms.join(', '):undefined,
 datePublished:facts.publishedAt,dateModified:facts.updatedAt,featureList:facts.useCases.length?facts.useCases:undefined,
 offers:facts.startingPrice!==null?{'@type':'Offer',price:facts.startingPrice,priceCurrency:facts.currency,url:facts.website}:undefined,
 aggregateRating:facts.reviews&&facts.rating?{'@type':'AggregateRating',ratingValue:facts.rating,reviewCount:facts.reviews,bestRating:5,worstRating:1}:undefined};}
export function productMarkdown(f:PublicProductFacts){return [`# ${f.name}`,'',`> ${f.tagline}`,'',`Canonical: ${f.url}`,`Updated: ${f.updatedAt}`,`Published: ${f.publishedAt}`,`Source: ${f.source}`,'',`- Website: ${f.website}`,`- Pricing: ${f.pricingLabel}${f.startingPrice!==null?` (starting at ${f.startingPrice} ${f.currency})`:''}`,`- Reviews: ${f.reviews}`,`- Rating: ${f.rating??'Not rated'}`,`- Categories: ${f.categories.join(', ')}`,'','## About','',f.description,
 ...[['Problem',f.problem],['Solution',f.solution],['What makes it different',f.differentiator]].flatMap(([label,value])=>value?['','## '+label,'',value]:[]),
 ...[['Platforms',f.platforms],['Built for',f.audience],['Use cases',f.useCases],['Tags',f.tags],['Tech stack',f.tech],['Alternatives',f.alternatives]].flatMap(([label,values])=>(values as string[]).length?['','## '+label,'',...(values as string[]).map(v=>'- '+v)]:[]),
 '','## Screenshots','',...f.screenshots.map((url,i)=>`- [${f.name} screenshot ${i+1}](${url})`),'','## Links','',`- Product: ${f.url}`,`- Reviews: ${f.url}/reviews`,''].join('\n');}
