'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, KeyRound, Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/Input';

interface AdminLoginCardProps {
  defaultLocalPasscodeActive: boolean;
  error: string | null;
  onSignIn: (passcode: string) => Promise<boolean>;
}

/**
 * Clean monochrome studio login card protecting product analytics, CMS CRUD, and inquiries.
 */
export function AdminLoginCard({
  defaultLocalPasscodeActive,
  error,
  onSignIn,
}: AdminLoginCardProps) {
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSignIn(passcode);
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

      <div className="rounded-subtle border border-hairline bg-pure p-card shadow-soft">
        <div className="mb-6 border-b border-hairline pb-5">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
            Studio Dashboard
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Sign in to check product visits, linger time, customer inquiries,
            and manage your catalog.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="studio-passcode">Studio Passcode</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <Input
                id="studio-passcode"
                type="password"
                required
                placeholder="Enter studio passcode"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {defaultLocalPasscodeActive ? (
            <div className="flex items-center justify-between gap-2 rounded-subtle bg-surface px-3.5 py-2.5 text-xs text-ink-secondary">
              <span>
                Default passcode:{' '}
                <strong className="font-medium text-ink">
                  motif-studio-2026
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setPasscode('motif-studio-2026')}
                className="inline-flex items-center gap-1 font-medium text-ink underline"
              >
                <KeyRound className="h-3 w-3" />
                Fill
              </button>
            </div>
          ) : null}

          {error ? (
            <p className="text-xs font-medium text-studio-danger">{error}</p>
          ) : null}

          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? 'Signing in...' : 'Open Dashboard'}
          </Button>
        </form>
      </div>
    </div>
  );
}
