import { TRPCClientError } from '@trpc/client';

/** Shows the server's message for throttling; keeps everything else generic. */
export function friendlyError(err: unknown, fallback: string): string {
  if (
    err instanceof TRPCClientError &&
    (err.data as { code?: string } | null)?.code === 'TOO_MANY_REQUESTS'
  ) {
    return err.message;
  }
  return fallback;
}
