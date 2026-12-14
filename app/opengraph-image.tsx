import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';

export const alt = 'NoneKnow — free, self-destructing, zero-knowledge messages';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const logo = `data:image/png;base64,${(
    await readFile(join(process.cwd(), 'public', 'icon-512.png'))
  ).toString('base64')}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 80,
          background: '#0b1325',
          color: '#e8eefb',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={84} height={84} alt="" style={{ borderRadius: 20 }} />
          <div style={{ fontSize: 44, fontWeight: 700 }}>NoneKnow</div>
        </div>
        <div style={{ fontSize: 76, fontWeight: 800, marginTop: 40, lineHeight: 1.05 }}>
          Secrets that vanish after reading.
        </div>
        <div style={{ fontSize: 34, marginTop: 28, color: '#9aa9c4' }}>
          Free · Open source · Encrypted in your browser · No account
        </div>
      </div>
    ),
    size,
  );
}
