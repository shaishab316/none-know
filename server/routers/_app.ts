import { router } from '../trpc';
import { messageRouter } from './message';
import { handoffRouter } from './handoff';
import { inboxRouter } from './inbox';

export const appRouter = router({
  message: messageRouter,
  handoff: handoffRouter,
  inbox: inboxRouter,
});

export type AppRouter = typeof appRouter;
