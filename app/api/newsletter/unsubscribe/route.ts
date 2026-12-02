import { sql } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  let email = '';
  try {
    const contentType = request.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const body = await request.json();
      email = String(body.email ?? '');
    } else {
      const form = await request.formData();
      email = String(form.get('email') ?? '');
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  email = email.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Provide a valid email address' }, { status: 400 });
  }

  try {
    await sql`delete from subscribers where lower(email) = ${email}`;
    // If request came from web browser form, redirect to confirmation
    if (!request.headers.get('accept')?.includes('application/json')) {
      return NextResponse.redirect(new URL(`/newsletter/unsubscribe?email=${encodeURIComponent(email)}&status=done`, request.url));
    }
    return NextResponse.json({ ok: true, message: 'Unsubscribed successfully' });
  } catch (err) {
    return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
  }
}
