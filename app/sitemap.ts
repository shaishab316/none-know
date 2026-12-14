import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, priority: 1, changeFrequency: 'monthly' },
    { url: `${SITE_URL}/how-it-works`, priority: 0.8, changeFrequency: 'monthly' },
    { url: `${SITE_URL}/inbox`, priority: 0.9, changeFrequency: 'monthly' },
    { url: `${SITE_URL}/use-cases`, priority: 0.9, changeFrequency: 'monthly' },
    { url: `${SITE_URL}/security`, priority: 0.8, changeFrequency: 'monthly' },
    { url: `${SITE_URL}/terms`, priority: 0.3, changeFrequency: 'yearly' },
  ];
}
