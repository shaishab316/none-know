import { createHmac, randomBytes } from 'node:crypto';
import { connectDB } from '@/lib/db';
import RateLimit from '@/models/RateLimit';

// Keyed with an existing secret so no new env var is needed. If it is ever
// missing we fall back to a per-process random key (limits still work).
const FALLBACK = randomBytes(32);
const KEY = process.env.TURNSTILE_SECRET_KEY ?? FALLBACK;

/** The caller's IP as the host reports it, or null if it doesn't look like one. */
export function clientIp(headers: Headers): string | null {
  const ip =
    headers.get('x-real-ip') ?? headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '';
  return /^[0-9a-fA-F:.]{2,45}$/.test(ip) ? ip : null;
}

/**
 * Rate limiting keeps only a keyed hash of the IP, unusable outside this server,
 * and the row deletes itself when the window ends (at most an hour). The one place
 * an IP is stored is a message sent to an inbox, encrypted so only its owner can read it.
 */
export function clientId(headers: Headers): string {
  const ip = clientIp(headers) ?? 'unknown';
  return createHmac('sha256', KEY).update(ip).digest('base64url').slice(0, 22);
}

/**
 * Fixed-window counter. Returns how many seconds to wait if the limit is
 * exceeded, otherwise 0. Atomic, so parallel requests can't race past it.
 */
export async function hit(
  bucket: string,
  client: string,
  limit: number,
  windowSec: number,
): Promise<number> {
  await connectDB();
  const now = Date.now();
  const win = Math.floor(now / (windowSec * 1000));
  const _id = `${bucket}:${client}:${win}`;
  const expireAt = new Date((win + 1) * windowSec * 1000);

  const run = () =>
    RateLimit.findOneAndUpdate(
      { _id },
      { $inc: { n: 1 }, $setOnInsert: { expireAt } },
      { upsert: true, returnDocument: 'after' },
    );

  let doc;
  try {
    doc = await run();
  } catch (e) {
    // Two first-ever requests can race on the upsert; retry once.
    if ((e as { code?: number }).code !== 11000) throw e;
    doc = await run();
  }
  return doc && doc.n > limit
    ? Math.max(1, Math.ceil((expireAt.getTime() - now) / 1000))
    : 0;
}
