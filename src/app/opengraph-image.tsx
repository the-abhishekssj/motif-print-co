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

export default function OpenGraphImage() {
  const theme = getStudioThemeHex();
  const markSrc = loadBrandMarkDataUri();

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
              fontSize: '28px',
              fontWeight: 700,
              letterSpacing: '0.08em',
            }}
          >
            MOTIF PRINT CO.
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
              fontWeight: 600,
              lineHeight: 1.04,
              letterSpacing: '-0.03em',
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
    },
  );
}
