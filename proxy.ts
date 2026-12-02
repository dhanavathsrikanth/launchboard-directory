import {sql} from '@/lib/db';
import { auth } from '@/lib/auth/server';
import { NextResponse, type NextRequest } from 'next/server';

// Exchanges the OAuth verifier for local session cookies before rendering.
const completeOAuth = auth.middleware({ loginUrl: '/auth/sign-in' });

export default async function proxy(request: NextRequest) {
  if (request.nextUrl.searchParams.has('neon_auth_session_verifier')) {
    return completeOAuth(request);
  }
  // A streamed App Router notFound can already have committed HTTP 200. Resolve
  // public product existence before rendering so missing/private URLs are real 404s.
  if(request.nextUrl.pathname.startsWith('/products/')){
    const match=/^\/products\/([^/]+)(?:\/reviews)?\/?$/.exec(request.nextUrl.pathname);
    let slug='';try{slug=match?decodeURIComponent(match[1]):'';}catch{}
    const product=slug?(await sql`select id from products where slug=${slug} and status='approved' limit 1`)[0]:null;
    if(!product)return new NextResponse(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>Product not found — Launchboard</title></head><body style="margin:0;background:#f7f8fa;color:#17202f;font-family:ui-sans-serif,system-ui,sans-serif"><main style="max-width:640px;margin:12vh auto;padding:32px"><a href="/" style="color:inherit;text-decoration:none;font-weight:600">Launchboard</a><section style="margin-top:32px;padding:32px;border:1px solid #e4e7ec;border-radius:8px;background:white"><h1 style="font-size:29px;letter-spacing:-1px">Product not found</h1><p style="font-size:14px;line-height:1.8;color:#657080">This product is unavailable or has not been published.</p><a href="/products" style="display:inline-block;margin-top:12px;color:#17202f">Browse approved products →</a></section></main></body></html>`,{status:404,headers:{'content-type':'text/html; charset=utf-8','x-robots-tag':'noindex, follow','cache-control':'no-store'}});
  }
  // Pages and server actions enforce access; public product browsing stays open.
  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/dashboard/:path*', '/admin/:path*', '/products/:path*'],
};
