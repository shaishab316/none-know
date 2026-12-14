import { initTRPC } from '@trpc/server';

const t = initTRPC.create({
  // Never leak stack traces or internals to the browser.
  errorFormatter({ shape }) {
    return {
      ...shape,
      data: { ...shape.data, stack: undefined },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;
