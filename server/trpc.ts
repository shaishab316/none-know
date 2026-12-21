import { initTRPC, TRPCError } from '@trpc/server';
import { clientId, clientIp, hit } from '@/lib/rate-limit';

export type Context = { client: string; ip: string | null };

const t = initTRPC.context<Context>().create({
  // Never leak stack traces or internals to the browser.
  errorFormatter({ shape }) {
    return {
      ...shape,
      data: { ...shape.data, stack: undefined },
    };
  },
});

export const createContext = ({ req }: { req: Request }): Context => ({
  client: clientId(req.headers),
  ip: clientIp(req.headers),
});

/**
 * Per-client throttle. `bucket` names the limit, `limit` is the allowed hits
 * per `windowSec`. Pass `by` to also scope it (e.g. per inbox id).
 */
export const limited = (
  bucket: string,
  limit: number,
  windowSec: number,
  by?: (input: unknown) => string,
) =>
  t.middleware(async ({ ctx, getRawInput, next }) => {
    const scope = by ? `${bucket}:${by(await getRawInput())}` : bucket;
    const wait = await hit(scope, ctx.client, limit, windowSec);
    if (wait > 0) {
      throw new TRPCError({
        code: 'TOO_MANY_REQUESTS',
        message: `Too many requests. Please try again in ${
          wait >= 90 ? `${Math.ceil(wait / 60)} minutes` : `${wait} seconds`
        }.`,
      });
    }
    return next();
  });

export const router = t.router;
export const publicProcedure = t.procedure;
