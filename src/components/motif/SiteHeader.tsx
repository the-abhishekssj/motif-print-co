import Link from 'next/link';
import type { StudioSettings } from '@/lib/data/types';
import { buildWhatsAppUrl } from '@/lib/utils/format';
import { Button } from '@/components/ui/Button';

interface SiteHeaderProps {
  settings: StudioSettings;
}

/**
 * Minimalist gallery header with spacious alignment and refined pill CTA.
 */
export function SiteHeader({ settings }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-header max-w-studio items-center justify-between gap-6 px-gutter">
        <Link
          href="/"
          className="font-display text-lg font-semibold tracking-tight text-ink transition-opacity hover:opacity-75"
        >
          {settings.studio_name}
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-10 text-sm text-ink-secondary md:flex"
        >
          <Link href="/#catalog" className="transition-colors hover:text-ink">
            Collection
          </Link>
          <Link href="/#craft-lab" className="transition-colors hover:text-ink">
            3D Studio
          </Link>
          <Link href="/#contact" className="transition-colors hover:text-ink">
            Visit &amp; Contact
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
            <Link href="/admin">Studio CMS</Link>
          </Button>
          <Button variant="primary" size="sm" asChild>
            <a
              href={buildWhatsAppUrl({ phone: settings.whatsapp_number })}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp Studio
            </a>
          </Button>
        </div>
      </div>
    </header>
  );
}
