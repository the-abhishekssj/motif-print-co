import { NextRequest, NextResponse } from 'next/server';
import {
  createSessionToken,
  getClearCookieConfig,
  getSessionCookieConfig,
  isAdminAuthenticated,
  isDefaultLocalPasscodeActive,
  verifyPasscode,
} from '@/lib/auth/adminSession';
import { getStorageMode } from '@/lib/data/repository';

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({
    authenticated,
    storageMode: getStorageMode(),
    defaultLocalPasscodeActive: isDefaultLocalPasscodeActive(),
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { passcode?: string };
    if (!body.passcode || !verifyPasscode(body.passcode)) {
      return NextResponse.json(
        { error: 'Invalid studio passcode' },
        { status: 401 },
      );
    }

    const token = createSessionToken();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(getSessionCookieConfig(token));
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
