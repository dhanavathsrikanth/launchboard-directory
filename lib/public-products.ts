import {cache} from 'react';
import {getProductBySlug} from './db/queries';
import {getExtra} from './directory-data';
import {productFacts} from './product-facts';
import {verifyLaunchBadge} from './launch-badge';
import {cachedLaunchBadge,requiresLaunchBadge} from './launch-badge-policy';
export const getPublicProduct=cache(async(slug:string,userId?:string|null)=>{
 const product=await getProductBySlug(slug,userId);if(!product)return null;
 const extra=await getExtra(product.id);
 if(requiresLaunchBadge(extra,product.premiumListing)){
  const cached=cachedLaunchBadge(extra,product.website);
  if(cached!==null)extra.badgeFollowed=cached;
  else try{await verifyLaunchBadge(product.id);extra.badgeFollowed=true;}catch{extra.badgeFollowed=false;}
 }
 return {product,extra,facts:productFacts(product,extra)};
});
