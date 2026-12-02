import { NextRequest, NextResponse } from 'next/server';
import {
  authenticateAdminCredentials,
  clearFailedAttempts,
  getAdminAuthMode,
  getAdminAuthSession,
  getClearCookieConfig,
  getSessionCookieConfig,
  isRateLimited,
  recordFailedAttempt,
} from '@/lib/auth/adminSession';
import { getStorageMode } from '@/lib/data/repository';

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') || 'local';
}

export async function GET() {
  const session = await getAdminAuthSession();
  return NextResponse.json({
    authenticated: session.authenticated,
    email: session.email,
    authMode: getAdminAuthMode(),
    storageMode: getStorageMode(),
  });
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rateCheck = isRateLimited(ip);
  if (rateCheck.limited) {
    return NextResponse.json(
      {
        error: `Too many failed sign-in attempts. Try again in ${Math.ceil(rateCheck.retryAfterSeconds / 60)} minute(s).`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rateCheck.retryAfterSeconds) },
      },
    );
  }

  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const result = await authenticateAdminCredentials({
      email: body.email || '',
      password: body.password || '',
    });

    if (!result.ok) {
      if (result.status === 401 || result.status === 403) {
        recordFailedAttempt(ip);
      }
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    clearFailedAttempts(ip);
    const response = NextResponse.json({
      ok: true,
      email: result.email,
      authMode: getAdminAuthMode(),
    });
    response.cookies.set(getSessionCookieConfig(result.token));
    return response;
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(getClearCookieConfig());
  return response;
}
