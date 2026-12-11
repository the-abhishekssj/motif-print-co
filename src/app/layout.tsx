import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/utils/format';
import './globals.css';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Motif Print Co. Custom Photo Printing, Framing & 3D Studio',
  description:
    'Bespoke photography printing on archival cotton rag frames, textured canvases, ceramic mugs, mason jars, insulated flasks, apparel, and optical acrylic objects.',
  alternates: {
    canonical: '/',
  },
  verification: {
    google: '3xIFkGO2xIIPVwm8wAyL7UjfqN7X3515q-PK_mf1-0Y',
  },
  openGraph: {
    title: 'Motif Print Co. Custom Photo Printing, Framing & 3D Studio',
    description:
      'Bespoke photography printing on archival cotton rag frames, textured canvases, ceramic mugs, mason jars, insulated flasks, apparel, and optical acrylic objects.',
    url: siteUrl,
    siteName: 'Motif Print Co.',
    type: 'website',
    images: [
      {
        url: '/brand/icon-512.png',
        width: 512,
        height: 512,
        alt: 'Motif Print Co.',
      },
    ],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', type: 'image/x-icon' },
      { url: '/brand/icon-48.png', type: 'image/png', sizes: '48x48' },
      { url: '/brand/icon-96.png', type: 'image/png', sizes: '96x96' },
      { url: '/brand/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/brand/thumbnail.svg', type: 'image/svg+xml' },
    ],
    shortcut: ['/favicon.ico'],
    apple: [
      {
        url: '/brand/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  },
};

const organizationSchemaJson = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Motif Print Co.',
  url: siteUrl,
  logo: `${siteUrl}/brand/icon-512.png`,
}).replace(/</g, '\\u003c');

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@400;500;600;700&display=swap"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: organizationSchemaJson }}
        />
      </head>
      <body className="flex min-h-screen flex-col bg-paper font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
