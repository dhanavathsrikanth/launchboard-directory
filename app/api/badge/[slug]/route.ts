import {getProductBySlug} from '@/lib/db/queries';
import {escapeMarkup} from '@/lib/backlinks';
export async function GET(_request:Request,{params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;const product=await getProductBySlug(slug);if(!product)return new Response('Listing not found',{status:404});
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="220" height="56" viewBox="0 0 220 56" role="img" aria-label="${escapeMarkup(product.name)} listed on Launchboard"><rect width="220" height="56" rx="12" fill="#101828"/><rect x="12" y="12" width="32" height="32" rx="9" fill="#facc15"/><path d="M30 17l-9 13h7l-3 9 12-15h-8z" fill="#101828"/><text x="56" y="23" fill="#aeb9cb" font-family="Arial,sans-serif" font-size="10" letter-spacing="1">LISTED ON</text><text x="56" y="41" fill="white" font-family="Arial,sans-serif" font-weight="700" font-size="17">Launchboard</text></svg>`;
 return new Response(svg,{headers:{'content-type':'image/svg+xml; charset=utf-8','cache-control':'public, max-age=300','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; sandbox",'x-content-type-options':'nosniff'}});
}
