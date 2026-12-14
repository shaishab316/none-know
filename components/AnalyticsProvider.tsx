'use client';

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next';

/**
 * Privacy-first analytics (Vercel Web Analytics is cookieless and stores no
 * IP addresses). On top of that:
 *  - pages that carry secrets (/read/*) are NEVER reported at all;
 *  - query strings and #fragments (which hold decryption keys) are stripped
 *    from every URL before it leaves the browser.
 */
function sanitize(event: BeforeSendEvent): BeforeSendEvent | null {
  try {
    const url = new URL(event.url);
    if (/^\/(read|h|send)(\/|$)/.test(url.pathname)) return null;
    if (/^\/inbox\/[^/]+/.test(url.pathname)) return null;
    url.search = '';
    url.hash = '';
    return { ...event, url: url.toString() };
  } catch {
    return null;
  }
}

export default function AnalyticsProvider() {
  return <Analytics beforeSend={sanitize} />;
}
