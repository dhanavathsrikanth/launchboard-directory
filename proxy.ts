import { auth } from '@/lib/auth/server';
import { NextResponse, type NextRequest } from 'next/server';

// Exchanges the OAuth verifier for local session cookies before rendering.
const completeOAuth = auth.middleware({ loginUrl: '/auth/sign-in' });

export default function proxy(request: NextRequest) {
  if (request.nextUrl.searchParams.has('neon_auth_session_verifier')) {
    return completeOAuth(request);
  }
  // Pages and server actions enforce access; public product browsing stays open.
  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/dashboard/:path*', '/admin/:path*', '/products/:path*'],
};
