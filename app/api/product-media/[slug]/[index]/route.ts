import {getPublicProduct} from '@/lib/public-products';
import {safeProductImage} from '@/lib/product-media';
export async function GET(_request:Request,{params}:{params:Promise<{slug:string;index:string}>}){
 const {slug,index}=await params;if(!/^[0-5]$/.test(index))return new Response(null,{status:404});
 const data=await getPublicProduct(slug);const images=data?.extra.screenshots;const value=Array.isArray(images)?images[Number(index)]:null;
 if(typeof value!=='string'||!safeProductImage(value))return new Response(null,{status:404});
 const match=/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(value);if(!match)return new Response(null,{status:404});
 return new Response(new Uint8Array(Buffer.from(match[2],'base64')),{headers:{'content-type':match[1],'cache-control':'public,max-age=300','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; sandbox"}});
}
