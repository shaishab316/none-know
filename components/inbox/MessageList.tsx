'use client';

import { useState } from 'react';
import {
  FiCheck,
  FiChevronLeft,
  FiChevronRight,
  FiCopy,
  FiInbox,
  FiTrash2,
} from 'react-icons/fi';
import { timeAgo, useNow } from '@/lib/time';
import MessageViewer from './MessageViewer';

/** Characters shown on a card before "…". The full text opens on click. */
const PREVIEW_CHARS = 20;

/** First PREVIEW_CHARS characters on one line (whole code points, so emoji stay intact). */
function preview(text: string) {
  const flat = Array.from(text.replace(/\s+/g, ' ').trim());
  return flat.length > PREVIEW_CHARS ? `${flat.slice(0, PREVIEW_CHARS).join('')}…` : flat.join('');
}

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
  pager,
}: {
  messages: Msg[];
  onDelete: (id: string) => void;
  /** Newest first. `page` counts from 0. Hidden when everything fits on one page. */
  pager?: {
    page: number;
    pageSize: number;
    total: number;
    loading: boolean;
    onPage: (page: number) => void;
  };
}) {
  const now = useNow();
  const [copied, setCopied] = useState('');
  const [confirming, setConfirming] = useState('');
  /** The open message, and the card it grows from. */
  const [viewing, setViewing] = useState<{ id: string; card: HTMLElement } | null>(null);
  const open = viewing && messages.find((m) => m.id === viewing.id && m.text !== null);

  const metaOf = (m: Msg) => (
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
  );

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
      <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-8 text-center">
        <FiInbox className="h-6 w-6 text-muted" aria-hidden="true" />
        <p className="mt-3 text-sm text-muted">No messages yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
    <ul className="space-y-3">
      {messages.map((m) => (
        <li key={m.id} className="pop overflow-hidden rounded-xl border border-line bg-bg">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-1.5">
            {metaOf(m)}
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
            <button
              type="button"
              onClick={(e) => setViewing({ id: m.id, card: e.currentTarget })}
              aria-label="Open message"
              className="block w-full truncate p-4 text-left font-mono text-sm hover:bg-surface-2"
            >
              {preview(m.text)}
            </button>
          )}
        </li>
      ))}
    </ul>
    {pager && pager.total > pager.pageSize && <Pager {...pager} />}
    {open && (
      <MessageViewer
        key={open.id}
        text={open.text!}
        meta={metaOf(open)}
        from={viewing.card}
        onClose={() => setViewing(null)}
      />
    )}
    </div>
  );
}

function Pager({
  page,
  pageSize,
  total,
  loading,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  loading: boolean;
  onPage: (page: number) => void;
}) {
  const last = Math.ceil(total / pageSize) - 1;
  const from = page * pageSize + 1;
  const to = Math.min(total, from + pageSize - 1);
  const btn =
    'flex h-10 w-10 items-center justify-center rounded-lg border border-line hover:bg-surface-2 disabled:opacity-40 disabled:hover:bg-transparent';
  return (
    <nav aria-label="Messages pages" className="flex items-center justify-between gap-3 pt-1">
      <button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={loading || page <= 0}
        aria-label="Newer messages"
        title="Newer"
        className={btn}
      >
        <FiChevronLeft aria-hidden="true" />
      </button>
      <span className={`text-sm tabular-nums text-muted ${loading ? 'opacity-60' : ''}`} aria-live="polite">
        {from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()}
      </span>
      <button
        type="button"
        onClick={() => onPage(page + 1)}
        disabled={loading || page >= last}
        aria-label="Older messages"
        title="Older"
        className={btn}
      >
        <FiChevronRight aria-hidden="true" />
      </button>
    </nav>
  );
}
