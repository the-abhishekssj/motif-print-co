'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ExternalLink, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface StudioHeaderProps {
  title: string;
  subtitle: string;
  email: string | null;
  onSignOut: () => void;
  error: string | null;
}

interface StudioPageShellProps extends StudioHeaderProps {
  stickyToolbar?: ReactNode;
  children: ReactNode;
}

/**
 * Sticky top workspace header combining mobile/desktop section titles with
 * optional pinned search, filter, and primary action toolbars.
 */
export function StudioPageShell({
  title,
  subtitle,
  email,
  onSignOut,
  error,
  stickyToolbar,
  children,
}: StudioPageShellProps) {
  return (
    <div>
      <div className="sticky top-0 z-30 border-b border-hairline bg-paper/95 pb-3.5 pt-4 backdrop-blur-md md:pb-4 md:pt-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Image
              src="/brand/lightTheme.svg"
              alt="Motif Print Co."
              width={2112}
              height={360}
              unoptimized
              priority
              className="mb-2 h-4 w-auto md:hidden"
            />
            <h1 className="font-display text-xl font-semibold tracking-tight text-ink md:text-display-md">
              {title}
            </h1>
            <p className="mt-0.5 text-xs text-ink-muted md:hidden">
              {email}
            </p>
            <p className="hidden text-sm text-ink-secondary md:mt-1 md:block">
              {subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <Button variant="outline" size="sm" asChild>
              <Link href="/" target="_blank" aria-label="View Storefront">
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onSignOut}
              aria-label="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {stickyToolbar ? (
          <div className="mt-3 border-t border-hairline/70 pt-3 md:mt-4 md:pt-4">
            {stickyToolbar}
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="mt-6 rounded-subtle border border-studio-danger/25 bg-studio-danger/10 px-4 py-3 text-sm text-studio-danger">
          {error}
        </div>
      ) : null}

      <div className="mt-6">{children}</div>
    </div>
  );
}
