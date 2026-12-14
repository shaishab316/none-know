'use client';

import { use, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { FiAlertTriangle, FiCheck, FiClock, FiCopy, FiEye, FiFileText, FiLock, FiUnlock } from 'react-icons/fi';
import { formatBytes } from '@/lib/limits';
import { Panel, Status, ghostBtn, primaryBtn } from '@/components/Panel';
import Spinner from '@/components/Spinner';
import { trpc } from '@/utils/trpc';
import { decryptFromSharing } from '@/lib/crypto-client';

// The key lives in the #fragment, which browsers never send to any server.
function subscribeToHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}
const getHashKey = () => window.location.hash.replace(/^#/, '');
const getServerHashKey = () => null;

function Problem({ title, text }: { title: string; text: string }) {
  return (
    <Panel>
      <Status icon={FiAlertTriangle} tone="danger" title={title}>
        {text}
      </Status>
      <div className="mt-8 flex justify-center">
        <Link href="/" className={primaryBtn}>
          Create your own link
        </Link>
      </div>
    </Panel>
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
  // Read-only: looking at the details never uses up a view.
  const peek = trpc.message.peek.useQuery(
    { id },
    { enabled: !!hashKey, retry: false, refetchOnWindowFocus: false },
  );
  const now = useNow(30_000);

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
      <Panel>
        <p className="flex items-center justify-center gap-3 text-muted">
          <Spinner /> Loading
        </p>
      </Panel>
    );
  }

  if (failure === 'gone') {
    return (
      <Problem
        title="This message is gone"
        text="It was already read, has expired, or never existed."
      />
    );
  }

  if (failure === 'key') {
    return (
      <Problem
        title="This link is incomplete"
        text="The key is missing or damaged. Ask the sender for the full link, including everything after the #."
      />
    );
  }

  if (message !== null && meta) {
    const lastView = meta.viewsRemaining === 0;
    return (
      <Panel wide>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-xl font-semibold tracking-tight">Your secret</h1>
          <button
            type="button"
            onClick={copy}
            className="flex min-h-11 min-w-28 items-center justify-center gap-2 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-2"
          >
            {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div className="mt-6 max-h-[50vh] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-bg p-5 font-mono text-sm leading-relaxed">
          {message}
        </div>

        <p
          className={`mt-6 flex items-start gap-3 rounded-lg p-3.5 text-sm ${lastView ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-brand'}`}
        >
          <FiClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {lastView
              ? 'Now destroyed. Copy it before you leave. It can’t be shown again.'
              : `${meta.viewsRemaining} more view${meta.viewsRemaining === 1 ? '' : 's'} allowed. Deleted by ${new Date(meta.ttl).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} at the latest.`}
          </span>
        </p>

        <div className="mt-8 flex justify-end">
          <Link href="/" className={ghostBtn}>
            Send a secret back
          </Link>
        </div>
      </Panel>
    );
  }

  if (!hashKey) {
    return (
      <Problem
        title="This link is incomplete"
        text="The key is missing. Ask the sender for the full link, including everything after the #."
      />
    );
  }

  if (peek.isLoading) {
    return (
      <Panel>
        <p className="flex items-center justify-center gap-3 text-muted">
          <Spinner /> Checking the link
        </p>
      </Panel>
    );
  }

  if (peek.error || !peek.data) {
    const throttled = peek.error?.data?.code === 'TOO_MANY_REQUESTS';
    return (
      <Problem
        title={throttled ? 'Slow down a moment' : 'This message is gone'}
        text={
          throttled
            ? peek.error!.message
            : 'It was already read, has expired, or never existed.'
        }
      />
    );
  }

  const d = peek.data;
  const rows = [
    {
      Icon: FiEye,
      label: 'Views left',
      value: `${d.viewsLeft}`,
    },
    {
      Icon: FiClock,
      label: 'Expires in',
      value: formatRemaining(new Date(d.expiresAt).getTime() - now),
    },
    { Icon: FiFileText, label: 'Size', value: formatBytes(d.bytes) },
    {
      Icon: FiLock,
      label: 'Encryption',
      value: 'AES-256',
    },
  ];

  return (
    <Panel>
      <Status icon={FiLock} title="A secret is waiting for you" />
      <dl className="mt-8 divide-y divide-line rounded-lg border border-line text-sm">
        {rows.map(({ Icon, label, value }) => (
          <div key={label} className="flex min-h-12 items-center gap-3 px-4">
            <Icon className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            <dt className="text-muted">{label}</dt>
            <dd className="ml-auto text-right font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={onReveal}
        disabled={busy}
        className="mt-6 flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:opacity-60"
      >
        {busy ? <Spinner /> : <FiUnlock aria-hidden="true" />}
        {busy ? 'Decrypting' : 'Open message'}
      </button>
      <p className="mt-4 text-center text-sm text-muted">
        {d.viewsLeft === 1
          ? 'Opening it uses the last view. It is deleted afterwards.'
          : 'Opening it uses one view.'}
      </p>
    </Panel>
  );
}

/** Re-renders on an interval so the countdown stays current. */
function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(i);
  }, [ms]);
  return now;
}

function formatRemaining(ms: number) {
  const min = Math.max(0, Math.floor(ms / 60_000));
  if (min < 1) return 'under a minute';
  const d = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  if (d >= 365) return `${Math.floor(d / 365)}y ${Math.floor((d % 365) / 30)}mo`;
  if (d >= 30) return `${Math.floor(d / 30)}mo ${d % 30}d`;
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m} min`;
}
