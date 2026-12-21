'use client';

import { useState } from 'react';
import { FiCheck, FiChevronDown, FiCopy, FiInbox, FiTrash2 } from 'react-icons/fi';
import Spinner from '@/components/Spinner';
import { timeAgo, useNow } from '@/lib/time';

export type Msg = {
  id: string;
  text: string | null;
  at: string;
  /** Optional, typed by the sender; not verified. */
  name?: string | null;
  /** The IP the message was sent from, as the server saw it. */
  ip?: string | null;
};

export const fmt = (d: Date | string) =>
  new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

/**
 * Decrypted messages. Time reads as "5 min ago" (hover for the exact time),
 * Copy is one tap, and Delete asks once, since it can't be undone.
 */
export default function MessageList({
  messages,
  onDelete,
  onMore,
  loadingMore,
}: {
  messages: Msg[];
  onDelete: (id: string) => void;
  /** Set when older messages are left to load. */
  onMore?: () => void;
  loadingMore?: boolean;
}) {
  const now = useNow();
  const [copied, setCopied] = useState('');
  const [confirming, setConfirming] = useState('');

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
      <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-10 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
          <FiInbox className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-4 font-medium">No messages yet</p>
        <p className="mt-1 text-sm text-muted">Share your send link to receive one.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
    <ul className="space-y-3">
      {messages.map((m) => (
        <li key={m.id} className="pop overflow-hidden rounded-xl border border-line bg-bg">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-1.5">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-xs">
              {m.name && (
                <span className="max-w-48 truncate font-semibold" title="Name given by the sender">
                  {m.name}
                </span>
              )}
              {m.ip && (
                <span className="font-mono text-muted" title="Sent from this IP address">
                  {m.ip}
                </span>
              )}
              <time dateTime={m.at} title={fmt(m.at)} className="text-muted">
                {timeAgo(m.at, now)}
              </time>
            </div>
            <div className="flex items-center gap-1">
              {confirming === m.id ? (
                <>
                  <span className="mr-1 text-xs text-muted">Delete for good?</span>
                  <button
                    type="button"
                    onClick={() => onDelete(m.id)}
                    className="min-h-9 rounded-md bg-danger px-3 text-xs font-semibold text-bg hover:opacity-90"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirming('')}
                    className="min-h-9 rounded-md px-3 text-xs font-medium hover:bg-surface-2"
                  >
                    Keep
                  </button>
                </>
              ) : (
                <>
                  {m.text !== null && (
                    <button
                      type="button"
                      onClick={() => copy(m.id, m.text!)}
                      className="flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium hover:bg-surface-2"
                    >
                      {copied === m.id ? (
                        <FiCheck className="text-brand" aria-hidden="true" />
                      ) : (
                        <FiCopy aria-hidden="true" />
                      )}
                      {copied === m.id ? 'Copied' : 'Copy'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setConfirming(m.id)}
                    aria-label="Delete message"
                    className="flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-danger-soft hover:text-danger"
                  >
                    <FiTrash2 aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
          {m.text === null ? (
            <p className="p-4 text-sm text-danger">
              Couldn’t be decrypted. It is corrupted or not for this inbox.
            </p>
          ) : (
            <p className="max-h-72 overflow-auto whitespace-pre-wrap break-words p-4 font-mono text-sm leading-relaxed">
              {m.text}
            </p>
          )}
        </li>
      ))}
    </ul>
    {onMore && (
      <button
        type="button"
        onClick={onMore}
        disabled={loadingMore}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line text-sm font-medium hover:bg-surface-2 disabled:opacity-60"
      >
        {loadingMore ? <Spinner /> : <FiChevronDown aria-hidden="true" />}
        {loadingMore ? 'Loading' : 'Load older messages'}
      </button>
    )}
    </div>
  );
}
