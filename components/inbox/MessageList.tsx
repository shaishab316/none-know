'use client';

import { useState } from 'react';
import { FiCheck, FiCopy, FiTrash2 } from 'react-icons/fi';

export type Msg = { id: string; text: string | null; at: string };

export const fmt = (d: Date | string) =>
  new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

/** Decrypted messages with copy and delete. Used by the owner page and by recovery. */
export default function MessageList({
  messages,
  onDelete,
}: {
  messages: Msg[];
  onDelete: (id: string) => void;
}) {
  const [copied, setCopied] = useState('');

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      /* clipboard blocked */
    }
  }

  if (messages.length === 0) {
    return (
      <p className="rounded-lg bg-bg p-10 text-center text-muted">
        Nothing yet. Share your send link, then refresh.
      </p>
    );
  }

  return (
    <ul className="space-y-4">
      {messages.map((m) => (
        <li key={m.id} className="pop rounded-xl border border-line p-5">
          <div className="mb-3 flex items-center justify-between gap-3 text-xs text-muted">
            <time>{fmt(m.at)}</time>
            <div className="flex gap-1">
              {m.text !== null && (
                <button
                  type="button"
                  onClick={() => copy(m.id, m.text!)}
                  className="flex min-h-9 items-center gap-1.5 rounded-md px-2.5 hover:bg-surface-2"
                >
                  {copied === m.id ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
                  {copied === m.id ? 'Copied' : 'Copy'}
                </button>
              )}
              <button
                type="button"
                onClick={() => onDelete(m.id)}
                className="flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-danger hover:bg-danger-soft"
              >
                <FiTrash2 aria-hidden="true" /> Delete
              </button>
            </div>
          </div>
          {m.text === null ? (
            <p className="text-sm text-danger">
              Couldn’t be decrypted. It is corrupted or not for this inbox.
            </p>
          ) : (
            <p className="whitespace-pre-wrap break-words font-mono text-sm leading-relaxed">
              {m.text}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}
