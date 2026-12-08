import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Motif Print Co. — Custom Photo Printing, Framing & 3D Studio',
  description:
    'Bespoke photography printing on archival cotton rag frames, textured canvases, ceramic mugs, mason jars, insulated flasks, apparel, and optical acrylic objects.',
  icons: {
    icon: [{ url: '/brand/thumbnail.svg', type: 'image/svg+xml' }],
  },
};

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
      </head>
      <body className="flex min-h-screen flex-col bg-paper font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
