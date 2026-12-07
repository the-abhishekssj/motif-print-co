import Image from 'next/image';
import Link from 'next/link';
import type { StudioSettings } from '@/lib/data/types';
import { buildTelUrl, buildWhatsAppUrl } from '@/lib/utils/format';

interface SiteFooterProps {
  settings: StudioSettings;
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

/**
 * Calm monochrome studio footer with walk-in hours, directory, and dedicated Socials section.
 */
export function SiteFooter({ settings }: SiteFooterProps) {
  return (
    <footer className="border-t border-hairline bg-surface/55">
      <div className="mx-auto grid max-w-studio gap-12 px-gutter py-section-sm md:grid-cols-12">
        <div className="md:col-span-4">
          <Link
            href="/"
            aria-label={settings.studio_name}
            className="inline-block transition-opacity hover:opacity-75"
          >
            <Image
              src="/brand/lightTheme.svg"
              alt={settings.studio_name}
              width={2156}
              height={360}
              unoptimized
              className="h-7 w-auto"
            />
          </Link>
          <p className="mt-3 max-w-prose-studio text-sm leading-relaxed text-ink-secondary">
            {settings.tagline}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-6 text-sm font-medium text-ink">
            <a
              href={buildWhatsAppUrl({ phone: settings.whatsapp_number })}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 transition-opacity hover:opacity-65"
            >
              WhatsApp Studio
            </a>
            <a
              href={buildTelUrl(settings.phone)}
              className="underline underline-offset-4 transition-opacity hover:opacity-65"
            >
              {settings.phone}
            </a>
          </div>
        </div>

        <div className="space-y-3 text-sm text-ink-secondary md:col-span-3">
          <span className="block font-medium text-ink">Visit the Workshop</span>
          <div className="space-y-2">
            <p>{settings.address}</p>
            <p>{settings.hours}</p>
            <a
              href={settings.maps_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block pt-1 font-medium text-ink underline underline-offset-4 hover:opacity-70"
            >
              Directions on Maps →
            </a>
          </div>
        </div>

        <div className="space-y-3 text-sm text-ink-secondary md:col-span-3">
          <span className="block font-medium text-ink">Directory</span>
          <ul className="space-y-2">
            <li>
              <Link href="/#catalog" className="hover:text-ink">
                Print Collection
              </Link>
            </li>
            <li>
              <Link href="/#craft-lab" className="hover:text-ink">
                Interactive 3D Studio
              </Link>
            </li>
            <li>
              <Link href="/#contact" className="hover:text-ink">
                Studio Inquiry
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3 text-sm text-ink-secondary md:col-span-2">
          <span className="block font-medium text-ink">Socials</span>
          <a
            href={settings.instagram_url || 'https://www.instagram.com/motifprintco.in/'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-ink transition-opacity hover:opacity-65"
          >
            <InstagramIcon className="h-5 w-5 shrink-0" />
            <span>{settings.instagram_handle || '@motifprintco'}</span>
          </a>
        </div>
      </div>

      <div className="border-t border-hairline/70 py-6">
        <div className="mx-auto flex max-w-studio flex-wrap items-center justify-between gap-3 px-gutter text-xs text-ink-muted">
          <span>
            © {new Date().getFullYear()} {settings.studio_name}
          </span>
          <span>Archival Photo Printing · Custom Framing · 3D Objects</span>
        </div>
      </div>
    </footer>
  );
}
