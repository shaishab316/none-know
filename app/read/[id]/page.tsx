'use client';

import { use, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { FiCheck, FiCopy, FiEye, FiAlertTriangle, FiClock } from 'react-icons/fi';
import { trpc } from '@/utils/trpc';
import { decryptFromSharing } from '@/lib/crypto-client';

// The key lives in the #fragment, which browsers never send to any server.
function subscribeToHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}
const getHashKey = () => window.location.hash.replace(/^#/, '');
const getServerHashKey = () => null;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        {children}
      </div>
    </main>
  );
}

function Problem({ title, text }: { title: string; text: string }) {
  return (
    <Shell>
      <div className="text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
          <FiAlertTriangle className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mt-2 text-muted">{text}</p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-brand px-5 font-semibold text-brand-fg hover:bg-brand-hover"
        >
          Create your own secret link
        </Link>
      </div>
    </Shell>
  );
}

export default function ReadMessagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const hashKey = useSyncExternalStore(subscribeToHash, getHashKey, getServerHashKey);

  const [message, setMessage] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ viewsRemaining: number; ttl: string } | null>(null);
  const [failure, setFailure] = useState<'gone' | 'key' | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const reveal = trpc.message.reveal.useMutation();

  async function onReveal() {
    if (!hashKey || busy) return;
    setBusy(true);
    try {
      const res = await reveal.mutateAsync({ id });
      try {
        const text = await decryptFromSharing(res.cipher, hashKey);
        setMessage(text);
        setMeta({ viewsRemaining: res.viewsRemaining, ttl: String(res.ttl) });
        // Remove the key from the address bar so it doesn't linger on screen
        // or get picked up by extensions after the message is revealed.
        history.replaceState(null, '', window.location.pathname);
      } catch {
        setFailure('key');
      }
    } catch {
      setFailure('gone');
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
  }

  if (hashKey === null) {
    return (
      <Shell>
        <p className="text-center text-muted">Loading…</p>
      </Shell>
    );
  }

  if (failure === 'gone') {
    return (
      <Problem
        title="This message is gone"
        text="It was already read, has expired, or never existed. For your safety, secret links work only as many times as the sender allowed."
      />
    );
  }

  if (failure === 'key') {
    return (
      <Problem
        title="This link is incomplete"
        text="The decryption key is missing or damaged, so the message can’t be unlocked. Ask the sender for the full link. Copy everything, including the part after the #."
      />
    );
  }

  if (message !== null && meta) {
    const lastView = meta.viewsRemaining === 0;
    return (
      <Shell>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-lg font-semibold">Your secret message</h1>
          <button
            type="button"
            onClick={copy}
            className="flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium hover:bg-surface-2"
          >
            {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="mt-4 max-h-[50vh] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-surface-2 p-4 text-[15px] leading-relaxed">
          {message}
        </div>

        <div
          className={`mt-4 flex items-start gap-2 rounded-lg p-3 text-sm ${lastView ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-brand'}`}
        >
          <FiClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            {lastView
              ? 'This message has now been destroyed. Copy it before you leave. It can’t be shown again.'
              : `${meta.viewsRemaining} more view${meta.viewsRemaining === 1 ? '' : 's'} allowed. Destroyed on ${new Date(meta.ttl).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} at the latest.`}
          </p>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
          <p className="text-sm text-muted">Need to send a secret back?</p>
          <Link
            href="/"
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-brand-fg hover:bg-brand-hover"
          >
            Create a secret link
          </Link>
        </div>
      </Shell>
    );
  }

  if (!hashKey) {
    return (
      <Problem
        title="This link is incomplete"
        text="The decryption key is missing. Ask the sender for the full link. Copy everything, including the part after the #."
      />
    );
  }

  return (
    <Shell>
      <div className="text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
          <FiEye className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="text-xl font-semibold">Someone sent you a secret</h1>
        <p className="mt-2 text-muted">
          It is encrypted and will be shown on this device only. Once opened,
          it may be destroyed and can’t be recovered.
        </p>
        <button
          type="button"
          onClick={onReveal}
          disabled={busy}
          className="mt-6 min-h-14 w-full rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:opacity-60"
        >
          {busy ? 'Decrypting…' : 'Reveal message'}
        </button>
        <p className="mt-4 text-xs text-muted">
          Zero-knowledge: decrypted in your browser. NoneKnow never sees the
          content.
        </p>
      </div>
    </Shell>
  );
}
