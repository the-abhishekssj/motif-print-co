import Image from 'next/image';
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
          aria-label={settings.studio_name}
          className="inline-flex shrink-0 items-center transition-opacity hover:opacity-75"
        >
          <Image
            src="/brand/MPCSmall.svg"
            alt={settings.studio_name}
            width={1460}
            height={360}
            unoptimized
            priority
            className="h-8 w-auto sm:hidden"
          />
          <Image
            src="/brand/lightTheme.svg"
            alt={settings.studio_name}
            width={2156}
            height={360}
            unoptimized
            priority
            className="hidden h-8 w-auto sm:block"
          />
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
