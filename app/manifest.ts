import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'NoneKnow — Self-destructing encrypted messages',
    short_name: 'NoneKnow',
    description: 'Free, open-source, zero-knowledge one-time secret links.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0b1325',
    theme_color: '#0b1325',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
