import type { MetadataRoute } from 'next';
import { getStudioThemeHex } from '@/lib/theme/tokens';

export default function manifest(): MetadataRoute.Manifest {
  const themeHex = getStudioThemeHex();

  return {
    name: 'Motif Print Co.',
    short_name: 'Motif Print',
    description:
      'Bespoke photography printing on archival cotton rag frames, textured canvases, ceramic mugs, mason jars, insulated flasks, apparel, and optical acrylic objects.',
    start_url: '/',
    display: 'standalone',
    background_color: themeHex.paper,
    theme_color: themeHex.ink,
    icons: [
      {
        src: '/brand/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/brand/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
