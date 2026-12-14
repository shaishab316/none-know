import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { ViewTransition } from 'react';
import { headers } from 'next/headers';
import './globals.css';
import TRPCProvider from '@/components/TRPCProvider';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import AnalyticsProvider from '@/components/AnalyticsProvider';
import JsonLd from '@/components/JsonLd';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import { KEYWORDS } from '@/lib/usecases';

const sans = Geist({
  subsets: ['latin'],
  variable: '--font-sans-face',
  display: 'swap',
});
const mono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-mono-face',
  display: 'swap',
});

const TITLE = 'Share Passwords Securely: Free Self-Destructing Messages | NoneKnow';
const DESCRIPTION =
  'Share passwords, API keys and private notes securely with a one-time, self-destructing link. Encrypted in your browser, burned after reading. Free, open source, no account.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s | ${SITE_NAME}` },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    title: TITLE,
    description: DESCRIPTION,
    url: '/',
    locale: 'en_US',
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f5f3ee' },
    { media: '(prefers-color-scheme: dark)', color: '#12110f' },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Reading the per-request nonce also makes rendering dynamic, which the
  // nonce-based CSP in proxy.ts requires.
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <SiteHeader />
        <div id="main" className="flex-1">
          <TRPCProvider>
            <ViewTransition>{children}</ViewTransition>
          </TRPCProvider>
        </div>
        <SiteFooter />
        <AnalyticsProvider />
        <JsonLd
          nonce={nonce}
          data={{
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'WebApplication',
                '@id': `${SITE_URL}/#app`,
                name: SITE_NAME,
                url: SITE_URL,
                description: DESCRIPTION,
                applicationCategory: 'SecurityApplication',
                operatingSystem: 'Any (web browser)',
                isAccessibleForFree: true,
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                license: 'https://opensource.org/license/mit',
                codeRepository: 'https://github.com/shaishab316/none-know',
                featureList: [
                  'Client-side AES-256-GCM encryption',
                  'Zero-knowledge: the server never sees the key',
                  'Self-destructs after a view limit or expiry',
                  'No account, no cookies',
                  'Open source',
                ],
              },
              {
                '@type': 'WebSite',
                '@id': `${SITE_URL}/#website`,
                url: SITE_URL,
                name: SITE_NAME,
              },
            ],
          }}
        />
      </body>
    </html>
  );
}
