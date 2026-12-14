'use client';

import {
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import Link from 'next/link';
import {
  FiAlertTriangle,
  FiCheck,
  FiCopy,
  FiKey,
  FiLock,
  FiRefreshCw,
  FiTrash2,
  FiUnlock,
} from 'react-icons/fi';
import { trpc } from '@/utils/trpc';
import {
  decryptFromInbox,
  deriveAuthToken,
  fingerprint,
  fromB64,
  passwordFactor,
  unwrapPrivateKey,
} from '@/lib/inbox-crypto';
import { getPasskeyFactor } from '@/lib/passkey';

const AUTO_LOCK_MS = 5 * 60_000;

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
const getHash = () => window.location.hash.replace(/^#/, '');
const getServerHash = () => null;

type Msg = { id: string; text: string | null; at: string };

type OpenedInbox = {
  method: 'password' | 'passkey';
  salt: string;
  iterations: number;
  credentialId: string | null;
  wrappedPrivateKey: string;
  publicKey: string;
  expiresAt: Date | string;
  maxMessages: number;
  submissions: {
    id: string;
    ephemeralPublicKey: string;
    cipher: string;
    createdAt: Date | string;
  }[];
};

function Shell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <main className={`mx-auto px-4 py-12 ${wide ? 'max-w-2xl' : 'max-w-xl'}`}>
      <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        {children}
      </div>
    </main>
  );
}

const fmt = (d: Date | string) =>
  new Date(d).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function OwnerInboxPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const ownerTokenB64 = useSyncExternalStore(subscribe, getHash, getServerHash);

  const open = trpc.inbox.open.useMutation();
  const del = trpc.inbox.deleteSubmission.useMutation();
  const destroy = trpc.inbox.destroy.useMutation();

  const [authToken, setAuthToken] = useState('');
  const [meta, setMeta] = useState<OpenedInbox | null>(null);
  const [missing, setMissing] = useState(false);
  const [privateKey, setPrivateKey] = useState<CryptoKey | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fp, setFp] = useState('');
  const [copied, setCopied] = useState('');
  const [destroyed, setDestroyed] = useState(false);
  const loaded = useRef(false);
  const lockTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const ownerToken =
    ownerTokenB64 && ownerTokenB64.length === 43 ? fromB64(ownerTokenB64) : null;

  // Fetch the (still locked) inbox once the owner secret is in the URL.
  useEffect(() => {
    if (!ownerToken || loaded.current) return;
    loaded.current = true;
    (async () => {
      try {
        const token = await deriveAuthToken(ownerToken);
        setAuthToken(token);
        const data = await open.mutateAsync({ id, authToken: token });
        setMeta(data);
        setFp((await fingerprint(data.publicKey)).short);
      } catch {
        setMissing(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerTokenB64]);

  const lock = useCallback(() => {
    setPrivateKey(null);
    setMessages([]);
    setPassword('');
    clearTimeout(lockTimer.current);
  }, []);

  const armLock = useCallback(() => {
    clearTimeout(lockTimer.current);
    lockTimer.current = setTimeout(lock, AUTO_LOCK_MS);
  }, [lock]);

  useEffect(() => () => clearTimeout(lockTimer.current), []);

  async function decryptAll(data: OpenedInbox, key: CryptoKey) {
    const out: Msg[] = await Promise.all(
      data.submissions.map(async (s) => {
        let text: string | null = null;
        try {
          text = await decryptFromInbox(key, s.ephemeralPublicKey, s.cipher, id);
        } catch {
          /* tampered or foreign ciphertext: shown as unreadable */
        }
        return { id: s.id, text, at: String(s.createdAt) };
      }),
    );
    setMessages(out.reverse());
  }

  async function unlock(e?: React.FormEvent) {
    e?.preventDefault();
    if (!meta || !ownerToken || busy) return;
    setBusy(true);
    setError('');
    try {
      const factor =
        meta.method === 'password'
          ? await passwordFactor(password, fromB64(meta.salt), meta.iterations)
          : await getPasskeyFactor(meta.credentialId!, meta.salt);
      const key = await unwrapPrivateKey(meta.wrappedPrivateKey, factor, ownerToken);
      setPrivateKey(key);
      setPassword('');
      await decryptAll(meta, key);
      armLock();
    } catch {
      setError(
        meta.method === 'password'
          ? 'Wrong password, or this isn’t the original private link.'
          : 'Couldn’t unlock with that passkey. Try again on the device that holds it.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    if (!privateKey) return;
    setBusy(true);
    try {
      const data = await open.mutateAsync({ id, authToken });
      setMeta(data);
      await decryptAll(data, privateKey);
      armLock();
    } finally {
      setBusy(false);
    }
  }

  async function remove(mid: string) {
    await del.mutateAsync({ id, authToken, submissionId: mid });
    setMessages((m) => m.filter((x) => x.id !== mid));
    armLock();
  }

  async function destroyInbox() {
    if (!window.confirm('Permanently delete this inbox and all its messages?')) return;
    await destroy.mutateAsync({ id, authToken });
    lock();
    setDestroyed(true);
  }

  async function copy(mid: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(mid);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      /* clipboard blocked */
    }
  }

  if (ownerTokenB64 === null) {
    return (
      <Shell>
        <p className="text-center text-muted">Loading…</p>
      </Shell>
    );
  }

  if (destroyed) {
    return (
      <Shell>
        <div className="text-center">
          <h1 className="text-xl font-semibold">Inbox deleted</h1>
          <p className="mt-2 text-muted">Everything was permanently removed.</p>
          <Link
            href="/inbox"
            className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-brand px-5 font-semibold text-brand-fg"
          >
            Create a new inbox
          </Link>
        </div>
      </Shell>
    );
  }

  if (!ownerToken || missing) {
    return (
      <Shell>
        <div className="text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
            <FiAlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold">
            {!ownerToken ? 'This private link is incomplete' : 'This inbox isn’t available'}
          </h1>
          <p className="mt-2 text-muted">
            {!ownerToken
              ? 'Use your full private manage link, including everything after the #.'
              : 'It has expired, was deleted, or the link is wrong.'}
          </p>
        </div>
      </Shell>
    );
  }

  if (!meta) {
    return (
      <Shell>
        <p className="text-center text-muted">Loading inbox…</p>
      </Shell>
    );
  }

  if (!privateKey) {
    return (
      <Shell>
        <div className="text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
            <FiLock className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold">Unlock your inbox</h1>
          <p className="mt-2 text-muted">
            {meta.submissions.length} encrypted message
            {meta.submissions.length === 1 ? '' : 's'} waiting. They’re opened
            only on this device.
          </p>
        </div>
        <form onSubmit={unlock} className="mt-6 space-y-4">
          {meta.method === 'password' ? (
            <div>
              <label htmlFor="pw" className="mb-2 block text-sm font-medium">
                Password
              </label>
              <input
                id="pw"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                autoFocus
                required
                className="w-full rounded-lg border border-line bg-surface px-3.5 py-3"
              />
            </div>
          ) : (
            <p className="rounded-lg bg-brand-soft p-3 text-center text-sm text-brand">
              You’ll be asked to confirm with your passkey.
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm text-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || (meta.method === 'password' && !password)}
            className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:opacity-50"
          >
            {meta.method === 'password' ? (
              <FiUnlock aria-hidden="true" />
            ) : (
              <FiKey aria-hidden="true" />
            )}
            {busy ? 'Unlocking…' : meta.method === 'password' ? 'Unlock' : 'Unlock with passkey'}
          </button>
        </form>
      </Shell>
    );
  }

  return (
    <Shell wide>
      <div onPointerMove={armLock} onKeyDown={armLock} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold">Your secure inbox</h1>
            <p className="text-sm text-muted">
              {messages.length} of {meta.maxMessages} messages · open until{' '}
              {fmt(meta.expiresAt)}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={refresh}
              disabled={busy}
              className="flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium hover:bg-surface-2"
            >
              <FiRefreshCw aria-hidden="true" /> Refresh
            </button>
            <button
              type="button"
              onClick={lock}
              className="flex min-h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium hover:bg-surface-2"
            >
              <FiLock aria-hidden="true" /> Lock
            </button>
          </div>
        </div>

        {messages.length === 0 ? (
          <p className="rounded-lg bg-surface-2 p-6 text-center text-muted">
            No messages yet. Share your send link and refresh.
          </p>
        ) : (
          <ul className="space-y-3">
            {messages.map((m) => (
              <li key={m.id} className="rounded-xl border border-line p-4">
                <div className="mb-2 flex items-center justify-between gap-3 text-xs text-muted">
                  <time>{fmt(m.at)}</time>
                  <div className="flex gap-1">
                    {m.text !== null && (
                      <button
                        type="button"
                        onClick={() => copy(m.id, m.text!)}
                        className="flex items-center gap-1 rounded-md px-2 py-1 hover:bg-surface-2"
                      >
                        {copied === m.id ? (
                          <FiCheck aria-hidden="true" />
                        ) : (
                          <FiCopy aria-hidden="true" />
                        )}
                        {copied === m.id ? 'Copied' : 'Copy'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(m.id)}
                      className="flex items-center gap-1 rounded-md px-2 py-1 text-danger hover:bg-danger-soft"
                    >
                      <FiTrash2 aria-hidden="true" /> Delete
                    </button>
                  </div>
                </div>
                {m.text === null ? (
                  <p className="text-sm text-danger">
                    Couldn’t be decrypted (corrupted or not for this inbox).
                  </p>
                ) : (
                  <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
                    {m.text}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
          <span>
            Key fingerprint <span className="font-mono">{fp}</span> · auto-locks
            after 5 min idle
          </span>
          <button
            type="button"
            onClick={destroyInbox}
            className="flex items-center gap-1 font-medium text-danger underline"
          >
            <FiTrash2 aria-hidden="true" /> Delete inbox
          </button>
        </div>
      </div>
    </Shell>
  );
}
