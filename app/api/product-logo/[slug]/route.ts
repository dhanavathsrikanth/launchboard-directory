import { getProductBySlug } from '@/lib/db/queries';
import { safeProductImage } from '@/lib/product-media';

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // The public query only returns approved products; draft media stays private.
  const product = await getProductBySlug(slug);
  const image = product?.logoUrl ?? '';
  const match = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/.exec(image);
  if(product&&image.startsWith('data:image/svg+xml'))return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" rx="32" fill="#f3f4f6"/><circle cx="128" cy="128" r="40" fill="#d1d5db"/></svg>',{headers:{'content-type':'image/svg+xml','cache-control':'public,max-age=300','content-security-policy':"default-src 'none'; sandbox"}});
  if (!match || !safeProductImage(image)) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(Buffer.from(match[2], 'base64')), { headers: {
    'content-type': match[1], 'cache-control': 'public, max-age=300',
    'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox",
  } });
}
