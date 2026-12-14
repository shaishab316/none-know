import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'NoneKnow — Self-destructing encrypted messages',
    short_name: 'NoneKnow',
    description: 'Free, open-source, zero-knowledge one-time secret links.',
    start_url: '/',
    display: 'standalone',
    background_color: '#12110f',
    theme_color: '#1b6b45',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
