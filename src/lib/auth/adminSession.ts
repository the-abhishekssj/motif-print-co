import crypto from 'crypto';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'motif_studio_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function getPasscode(): string {
  return process.env.ADMIN_PASSCODE || 'motif-studio-2026';
}

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || 'motif-local-dev-hmac-secret-key';
}

export function isDefaultLocalPasscodeActive(): boolean {
  return !process.env.ADMIN_PASSCODE;
}

function signPayload(payload: string): string {
  return crypto.createHmac('sha256', getSecret()).update(payload).digest('hex');
}

export function verifyPasscode(candidate: string): boolean {
  const expected = Buffer.from(getPasscode(), 'utf8');
  const actual = Buffer.from(candidate.trim(), 'utf8');
  if (expected.length !== actual.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, actual);
}

export function createSessionToken(): string {
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = `motif-admin:${issuedAt}`;
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const lastDot = token.lastIndexOf('.');
  if (lastDot <= 0) return false;
  const payload = token.slice(0, lastDot);
  const providedSig = token.slice(lastDot + 1);
  const expectedSig = signPayload(payload);

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return false;
  }

  const parts = payload.split(':');
  const issuedAt = Number(parts[1]);
  if (!Number.isFinite(issuedAt)) return false;
  const age = Math.floor(Date.now() / 1000) - issuedAt;
  return age >= 0 && age <= SESSION_TTL_SECONDS;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getSessionCookieConfig(token: string) {
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  };
}

export function getClearCookieConfig() {
  return {
    name: COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 0,
  };
}
