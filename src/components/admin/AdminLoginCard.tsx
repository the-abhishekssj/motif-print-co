'use client';

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Lock, Mail, ShieldAlert } from 'lucide-react';
import type { AdminAuthMode } from '@/lib/auth/adminSession';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/Input';

interface AdminLoginCardProps {
  authMode: AdminAuthMode;
  error: string | null;
  onSignIn: (email: string, password: string) => Promise<boolean>;
}

/**
 * Studio authentication gate backed by Supabase Auth or explicit hashed .env.local credentials.
 * Fails closed when authentication environment variables are unconfigured.
 */
export function AdminLoginCard({
  authMode,
  error,
  onSignIn,
}: AdminLoginCardProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSignIn(email, password);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[78vh] w-full max-w-md flex-col justify-center px-gutter py-section-sm">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-sm text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Storefront
      </Link>

      {authMode === 'unconfigured' ? (
        <div className="rounded-subtle border border-hairline bg-pure p-card shadow-soft">
          <div className="flex items-start gap-3 border-b border-hairline pb-4">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-studio-warning" />
            <div>
              <h1 className="font-display text-xl font-semibold tracking-tight text-ink">
                Studio Auth Not Configured
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                Access is locked until you set up your own private studio
                account. No default passwords exist.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4 text-xs leading-relaxed text-ink-secondary">
            <div>
              <span className="block font-medium text-ink">
                Option 1 — Supabase Auth (Recommended for Live Site)
              </span>
              <p className="mt-1">
                Create your admin user inside Supabase Dashboard → Authentication
                → Users, then set <code className="text-ink">NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
                <code className="text-ink">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>,{' '}
                <code className="text-ink">ADMIN_ALLOWED_EMAILS</code>, and{' '}
                <code className="text-ink">ADMIN_SESSION_SECRET</code> in{' '}
                <code className="text-ink">.env.local</code>.
              </p>
            </div>

            <div>
              <span className="block font-medium text-ink">
                Option 2 — Private Local Account
              </span>
              <p className="mt-1">
                Run <code className="text-ink">node scripts/create-admin.mjs</code>{' '}
                in your terminal to set your private email and salted password
                into <code className="text-ink">.env.local</code>, then restart
                the server.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-subtle border border-hairline bg-pure p-card shadow-soft">
          <div className="mb-6 border-b border-hairline pb-5">
            <Image
              src="/brand/lightTheme.svg"
              alt="Motif Print Co."
              width={2112}
              height={360}
              unoptimized
              priority
              className="mb-4 h-6 w-auto"
            />
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
              Studio Sign In
            </h1>
            <p className="mt-1.5 text-sm text-ink-secondary">
              {authMode === 'supabase'
                ? 'Sign in with your authorized studio Supabase account.'
                : 'Sign in with your configured studio administrator credentials.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="studio-email">Admin Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  id="studio-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@motifprint.co"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="studio-password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  id="studio-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {error ? (
              <p className="text-xs font-medium text-studio-danger">{error}</p>
            ) : null}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Verifying...' : 'Sign In to Dashboard'}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
