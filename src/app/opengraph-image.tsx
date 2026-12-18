import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getStudioThemeHex } from '@/lib/theme/tokens';

export const runtime = 'nodejs';
export const alt = 'Motif Print Co. — Custom Photo Printing, Framing & 3D Studio in Nashik';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

function loadBrandMarkDataUri(): string {
  const svgPath = join(process.cwd(), 'public', 'brand', 'thumbnail.svg');
  const svgBuffer = readFileSync(svgPath);
  return `data:image/svg+xml;base64,${svgBuffer.toString('base64')}`;
}

function loadSpaceGroteskFonts() {
  const regular = readFileSync(
    join(process.cwd(), 'public', 'fonts', 'SpaceGrotesk-Regular.ttf'),
  );
  const medium = readFileSync(
    join(process.cwd(), 'public', 'fonts', 'SpaceGrotesk-Medium.ttf'),
  );
  const bold = readFileSync(
    join(process.cwd(), 'public', 'fonts', 'SpaceGrotesk-Bold.ttf'),
  );

  return [
    {
      name: 'Space Grotesk',
      data: regular,
      style: 'normal' as const,
      weight: 400 as const,
    },
    {
      name: 'Space Grotesk',
      data: medium,
      style: 'normal' as const,
      weight: 500 as const,
    },
    {
      name: 'Space Grotesk',
      data: bold,
      style: 'normal' as const,
      weight: 700 as const,
    },
  ];
}

export default function OpenGraphImage() {
  const theme = getStudioThemeHex();
  const markSrc = loadBrandMarkDataUri();
  const fonts = loadSpaceGroteskFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: theme.paper,
          color: theme.ink,
          fontFamily: 'Space Grotesk',
          padding: '64px',
          border: `1px solid ${theme.hairline}`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={markSrc} alt="" width={64} height={64} />
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              fontSize: '28px',
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: '0.08em',
            }}
          >
            <div>MOTIF</div>
            <div>PRINT CO.</div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '24px',
            maxWidth: '920px',
          }}
        >
          <div
            style={{
              fontSize: '72px',
              fontWeight: 500,
              lineHeight: 1.02,
              letterSpacing: '-0.04em',
            }}
          >
            Photographs, given physical permanence.
          </div>
          <div
            style={{
              fontSize: '28px',
              color: theme.inkSecondary,
              lineHeight: 1.4,
            }}
          >
            Archival framing, canvases, ceramic mugs, mason jars, flasks, apparel &amp; acrylics.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: `1px solid ${theme.hairline}`,
            paddingTop: '24px',
            fontSize: '22px',
            color: theme.inkSecondary,
          }}
        >
          <div>M.G. Road, Nashik</div>
          <div>motifprintco.com</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts,
    },
  );
}
