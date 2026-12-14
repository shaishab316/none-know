import * as webpush from 'web-push';

/**
 * Web Push, content-free. The payload never carries message data (the server
 * has none): it only says "something arrived". Disabled unless VAPID keys exist.
 */
const PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const PRIVATE = process.env.VAPID_PRIVATE_KEY;
const SUBJECT = process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com';

export const pushEnabled = !!(PUBLIC && PRIVATE);

/**
 * Only real browser push services. Without this, an owner could point the
 * server at any URL they like (SSRF).
 */
const ALLOWED_HOSTS = [
  /(^|\.)fcm\.googleapis\.com$/,
  /(^|\.)push\.services\.mozilla\.com$/,
  /(^|\.)push\.apple\.com$/,
  /(^|\.)notify\.windows\.com$/,
];

export function isAllowedEndpoint(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && ALLOWED_HOSTS.some((re) => re.test(u.hostname));
  } catch {
    return false;
  }
}

export type StoredSub = { endpoint: string; p256dh: string; auth: string };

/** Returns the endpoints that are gone for good (404/410) so they can be dropped. */
export async function notify(subs: StoredSub[]): Promise<string[]> {
  if (!pushEnabled || subs.length === 0) return [];
  webpush.setVapidDetails(SUBJECT, PUBLIC!, PRIVATE!);
  const dead: string[] = [];
  await Promise.allSettled(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ t: 'new' }),
          { TTL: 60 * 60 * 24, urgency: 'normal', timeout: 4000 },
        );
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) dead.push(s.endpoint);
      }
    }),
  );
  return dead;
}
