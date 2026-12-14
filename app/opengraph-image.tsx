import { ImageResponse } from 'next/og';

export const alt = 'NoneKnow — free, self-destructing, zero-knowledge messages';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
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
          background: '#12110f',
          color: '#f1eee7',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: '#5ccf8f',
              display: 'flex',
            }}
          />
          <div style={{ fontSize: 44, fontWeight: 700 }}>NoneKnow</div>
        </div>
        <div style={{ fontSize: 76, fontWeight: 800, marginTop: 40, lineHeight: 1.05 }}>
          Secrets that vanish after reading.
        </div>
        <div style={{ fontSize: 34, marginTop: 28, color: '#a39d90' }}>
          Free · Open source · Encrypted in your browser · No account
        </div>
      </div>
    ),
    size,
  );
}
