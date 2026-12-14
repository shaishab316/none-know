import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter } from '@/server/routers/_app';
import { createContext } from '@/server/trpc';

/** Largest request we will even start parsing (a max message is ~135 KB). */
const MAX_BODY_BYTES = 200_000;
/** The client batches a handful of calls at most. */
const MAX_BATCH = 6;

const reject = (status: number, message: string) =>
  Response.json({ error: message }, { status });

/** Reads at most `limit` bytes; returns null if the body is larger. */
async function readCapped(req: Request, limit: number): Promise<string | null> {
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

const handler = async (req: Request) => {
  if (new URL(req.url).pathname.split(',').length > MAX_BATCH) {
    return reject(400, 'Too many calls in one request');
  }
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) {
    return reject(413, 'Request too large');
  }
  if (req.method === 'POST') {
    // Don't trust Content-Length alone (chunked bodies omit or lie about it).
    const body = await readCapped(req, MAX_BODY_BYTES);
    if (body === null) return reject(413, 'Request too large');
    req = new Request(req.url, { method: 'POST', headers: req.headers, body });
  }
  return fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext,
  });
};

export { handler as GET, handler as POST };
