import { observable } from '@trpc/server/observable';
import type { TRPCLink } from '@trpc/client';
import type { AppRouter } from '@/server/routers/_app';

/**
 * Records every call this page makes to the server, exactly as sent, so the
 * UI can show it. Long values are shortened for display and tokens are
 * hidden. Nothing here is ever sent anywhere.
 */
export type LoggedField = {
  name: string;
  value: string;
  note?: string;
  /** Length of a string value (the value itself is never kept). */
  len?: number;
  num?: number;
};

export type LoggedRequest = {
  id: number;
  at: number;
  path: string;
  fields: LoggedField[];
  status: 'sending' | 'ok' | 'failed';
};

const SECRET_FIELDS: Record<string, string> = {
  captchaToken: 'one-time proof you are human',
  authToken: 'proves you own the inbox (not the password)',
};

let entries: LoggedRequest[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const subscribeToLog = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getLog = () => entries;
export const getServerLog = (): LoggedRequest[] => [];

export function describeValue(v: unknown): string {
  if (typeof v === 'string') {
    return v.length > 40
      ? `"${v.slice(0, 14)}…" (${v.length.toLocaleString()} characters)`
      : JSON.stringify(v);
  }
  return JSON.stringify(v);
}

export function toFields(input: unknown): LoggedField[] {
  if (!input || typeof input !== 'object') return [];
  return Object.entries(input as Record<string, unknown>).map(([name, v]) => {
    if (name in SECRET_FIELDS) {
      return { name, value: '"•••••"', note: SECRET_FIELDS[name], len: String(v).length };
    }
    return {
      name,
      value: describeValue(v),
      len: typeof v === 'string' ? v.length : undefined,
      num: typeof v === 'number' ? v : undefined,
    };
  });
}

function update(id: number, status: LoggedRequest['status']) {
  entries = entries.map((e) => (e.id === id ? { ...e, status } : e));
  emit();
}

export const requestLogLink: TRPCLink<AppRouter> =
  () =>
  ({ op, next }) =>
    observable((observer) => {
      const id = nextId++;
      entries = [
        {
          id,
          at: Date.now(),
          path: op.path,
          fields: toFields(op.input),
          status: 'sending' as const,
        },
        ...entries,
      ].slice(0, 5);
      emit();
      const sub = next(op).subscribe({
        next: (v) => observer.next(v),
        error: (e) => {
          update(id, 'failed');
          observer.error(e);
        },
        complete: () => {
          update(id, 'ok');
          observer.complete();
        },
      });
      return () => sub.unsubscribe();
    });
