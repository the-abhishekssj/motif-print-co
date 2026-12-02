import crypto from 'crypto';
import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';

const COOKIE_NAME = 'motif_studio_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

export type AdminAuthMode = 'supabase' | 'env-local' | 'unconfigured';

export interface AdminAuthResult {
  authenticated: boolean;
  email: string | null;
  authMode: AdminAuthMode;
}

const failedAttemptsByIp = new Map<
  string,
  { count: number; resetAt: number }
>();

function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (!secret || secret.length < 16) {
    return null;
  }
  return secret;
}

function getAllowedAdminEmails(): string[] {
  const raw =
    process.env.ADMIN_ALLOWED_EMAILS || process.env.STUDIO_ADMIN_EMAIL || '';
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function isSupabaseAuthConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      getAllowedAdminEmails().length > 0 &&
      getSessionSecret(),
  );
}

function isLocalEnvAuthConfigured(): boolean {
  const email = process.env.STUDIO_ADMIN_EMAIL?.trim();
  const hasPassword = Boolean(
    process.env.STUDIO_ADMIN_PASSWORD_HASH?.trim() ||
      process.env.STUDIO_ADMIN_PASSWORD?.trim(),
  );
  return Boolean(email && hasPassword && getSessionSecret());
}

export function getAdminAuthMode(): AdminAuthMode {
  if (isSupabaseAuthConfigured()) return 'supabase';
  if (isLocalEnvAuthConfigured()) return 'env-local';
  return 'unconfigured';
}

export function isRateLimited(ip: string): {
  limited: boolean;
  retryAfterSeconds: number;
} {
  const entry = failedAttemptsByIp.get(ip);
  if (!entry) return { limited: false, retryAfterSeconds: 0 };
  const now = Date.now();
  if (now > entry.resetAt) {
    failedAttemptsByIp.delete(ip);
    return { limited: false, retryAfterSeconds: 0 };
  }
  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    return {
      limited: true,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }
  return { limited: false, retryAfterSeconds: 0 };
}

export function recordFailedAttempt(ip: string): void {
  const now = Date.now();
  const current = failedAttemptsByIp.get(ip);
  if (!current || now > current.resetAt) {
    failedAttemptsByIp.set(ip, {
      count: 1,
      resetAt: now + LOCKOUT_WINDOW_MS,
    });
    return;
  }
  failedAttemptsByIp.set(ip, {
    count: current.count + 1,
    resetAt: current.resetAt,
  });
}

export function clearFailedAttempts(ip: string): void {
  failedAttemptsByIp.delete(ip);
}

function verifyScryptPassword(candidate: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  const derived = crypto.scryptSync(candidate, salt, expected.length);
  if (expected.length !== derived.length) return false;
  return crypto.timingSafeEqual(expected, derived);
}

function signSessionToken(payloadObj: {
  email: string;
  mode: 'supabase' | 'env-local';
  issuedAt: number;
  supabaseAccessToken?: string;
}): string {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error('ADMIN_SESSION_SECRET is not configured.');
  }
  const encodedPayload = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString(
    'base64url',
  );
  const sig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

function decodeAndVerifySessionToken(token: string | undefined): {
  email: string;
  mode: 'supabase' | 'env-local';
  issuedAt: number;
  supabaseAccessToken?: string;
} | null {
  const secret = getSessionSecret();
  if (!token || !secret) return null;

  const dotIndex = token.lastIndexOf('.');
  if (dotIndex <= 0) return null;
  const encodedPayload = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as {
      email?: string;
      mode?: 'supabase' | 'env-local';
      issuedAt?: number;
      supabaseAccessToken?: string;
    };
    if (!parsed.email || !parsed.mode || !Number.isFinite(parsed.issuedAt)) {
      return null;
    }
    const age = Math.floor(Date.now() / 1000) - Number(parsed.issuedAt);
    if (age < 0 || age > SESSION_TTL_SECONDS) {
      return null;
    }
    return {
      email: parsed.email,
      mode: parsed.mode,
      issuedAt: Number(parsed.issuedAt),
      supabaseAccessToken: parsed.supabaseAccessToken,
    };
  } catch {
    return null;
  }
}

/**
 * Authenticates a studio admin using either real Supabase Auth (email + password + allowlist)
 * or explicit salted credentials configured in .env.local. Never falls back to default passwords.
 */
export async function authenticateAdminCredentials(params: {
  email: string;
  password: string;
}): Promise<{ ok: true; token: string; email: string } | { ok: false; error: string; status: number }> {
  const mode = getAdminAuthMode();
  if (mode === 'unconfigured') {
    return {
      ok: false,
      error:
        'Studio authentication is not configured. Configure Supabase Auth or set STUDIO_ADMIN_EMAIL, STUDIO_ADMIN_PASSWORD_HASH, and ADMIN_SESSION_SECRET in .env.local.',
      status: 503,
    };
  }

  const normalizedEmail = params.email.trim().toLowerCase();
  const password = params.password;

  if (!normalizedEmail || !password) {
    return { ok: false, error: 'Email and password are required.', status: 400 };
  }

  if (mode === 'supabase') {
    const allowed = getAllowedAdminEmails();
    if (!allowed.includes(normalizedEmail)) {
      return {
        ok: false,
        error: 'Invalid email or password.',
        status: 401,
      };
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.session || !data.user?.email) {
      return {
        ok: false,
        error: 'Invalid email or password.',
        status: 401,
      };
    }

    const verifiedEmail = data.user.email.toLowerCase();
    if (!allowed.includes(verifiedEmail)) {
      return {
        ok: false,
        error: 'This account is not authorized for Studio access.',
        status: 403,
      };
    }

    const token = signSessionToken({
      email: verifiedEmail,
      mode: 'supabase',
      issuedAt: Math.floor(Date.now() / 1000),
      supabaseAccessToken: data.session.access_token,
    });

    return { ok: true, token, email: verifiedEmail };
  }

  // Local Env Auth Mode (no default passwords!)
  const expectedEmail = (process.env.STUDIO_ADMIN_EMAIL || '')
    .trim()
    .toLowerCase();
  const emailBufA = Buffer.from(normalizedEmail, 'utf8');
  const emailBufB = Buffer.from(expectedEmail, 'utf8');
  const emailMatches =
    emailBufA.length === emailBufB.length &&
    crypto.timingSafeEqual(emailBufA, emailBufB);

  let passwordMatches = false;
  const storedHash = process.env.STUDIO_ADMIN_PASSWORD_HASH?.trim();
  const plainPassword = process.env.STUDIO_ADMIN_PASSWORD;

  if (storedHash) {
    passwordMatches = verifyScryptPassword(password, storedHash);
  } else if (plainPassword) {
    const pA = Buffer.from(password, 'utf8');
    const pB = Buffer.from(plainPassword, 'utf8');
    passwordMatches = pA.length === pB.length && crypto.timingSafeEqual(pA, pB);
  }

  if (!emailMatches || !passwordMatches) {
    return {
      ok: false,
      error: 'Invalid email or password.',
      status: 401,
    };
  }

  const token = signSessionToken({
    email: expectedEmail,
    mode: 'env-local',
    issuedAt: Math.floor(Date.now() / 1000),
  });
  return { ok: true, token, email: expectedEmail };
}

export async function getAdminAuthSession(): Promise<AdminAuthResult> {
  const mode = getAdminAuthMode();
  if (mode === 'unconfigured') {
    return { authenticated: false, email: null, authMode: mode };
  }

  const store = await cookies();
  const rawToken = store.get(COOKIE_NAME)?.value;
  const decoded = decodeAndVerifySessionToken(rawToken);
  if (!decoded || decoded.mode !== mode) {
    return { authenticated: false, email: null, authMode: mode };
  }

  if (mode === 'supabase') {
    if (!decoded.supabaseAccessToken) {
      return { authenticated: false, email: null, authMode: mode };
    }
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data, error } = await supabase.auth.getUser(
      decoded.supabaseAccessToken,
    );
    const email = data.user?.email?.toLowerCase() ?? null;
    if (error || !email || !getAllowedAdminEmails().includes(email)) {
      return { authenticated: false, email: null, authMode: mode };
    }
    return { authenticated: true, email, authMode: mode };
  }

  const expectedEmail = (process.env.STUDIO_ADMIN_EMAIL || '')
    .trim()
    .toLowerCase();
  if (decoded.email !== expectedEmail) {
    return { authenticated: false, email: null, authMode: mode };
  }

  return { authenticated: true, email: decoded.email, authMode: mode };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const session = await getAdminAuthSession();
  return session.authenticated;
}

export function getSessionCookieConfig(token: string) {
  return {
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'strict' as const,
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
    sameSite: 'strict' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  };
}
