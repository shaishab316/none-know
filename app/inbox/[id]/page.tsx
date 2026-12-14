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
  FiKey,
  FiLifeBuoy,
  FiLock,
  FiRefreshCw,
  FiTrash2,
  FiUnlock,
} from 'react-icons/fi';
import MessageList, { fmt, type Msg } from '@/components/inbox/MessageList';
import PhraseGrid from '@/components/inbox/PhraseGrid';
import { entropyToPhrase } from '@/lib/recovery-phrase';
import { Panel, Status, primaryBtn } from '@/components/Panel';
import Spinner from '@/components/Spinner';
import { friendlyError } from '@/lib/errors';
import { trpc } from '@/utils/trpc';
import {
  buildRecovery,
  decryptFromInbox,
  deriveAuthToken,
  fingerprint,
  fromB64,
  passwordFactor,
  unwrapPkcs8,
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

type OpenedInbox = {
  method: 'password' | 'passkey';
  salt: string;
  iterations: number;
  credentialId: string | null;
  wrappedPrivateKey: string;
  hasRecovery: boolean;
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
  const setRecovery = trpc.inbox.setRecovery.useMutation();
  const [adding, setAdding] = useState(false);
  const [recPassword, setRecPassword] = useState('');
  const [words, setWords] = useState<string[] | null>(null);
  const [destroyed, setDestroyed] = useState(false);
  const [notice, setNotice] = useState('');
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
      } catch (err) {
        const msg = friendlyError(err, '');
        if (msg) setNotice(msg);
        else setMissing(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerTokenB64]);

  const lock = useCallback(() => {
    setPrivateKey(null);
    setMessages([]);
    setPassword('');
    setRecPassword('');
    setWords(null);
    setAdding(false);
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
    setNotice('');
    try {
      const data = await open.mutateAsync({ id, authToken });
      setMeta(data);
      await decryptAll(data, privateKey);
      armLock();
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t refresh. Check your connection.'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(mid: string) {
    setNotice('');
    try {
      await del.mutateAsync({ id, authToken, submissionId: mid });
      setMessages((m) => m.filter((x) => x.id !== mid));
      armLock();
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t delete that message. Try again.'));
    }
  }

  async function destroyInbox() {
    if (!window.confirm('Permanently delete this inbox and all its messages?')) return;
    try {
      await destroy.mutateAsync({ id, authToken });
      lock();
      setDestroyed(true);
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t delete the inbox. Try again.'));
    }
  }

  /** Adds a recovery phrase to an inbox that has none. Needs the password/passkey again. */
  async function addRecovery(e?: React.FormEvent) {
    e?.preventDefault();
    if (!meta || !ownerToken || busy) return;
    setBusy(true);
    setNotice('');
    setError('');
    let unlocked = false;
    try {
      const factor =
        meta.method === 'password'
          ? await passwordFactor(recPassword, fromB64(meta.salt), meta.iterations)
          : await getPasskeyFactor(meta.credentialId!, meta.salt);
      const pkcs8 = await unwrapPkcs8(meta.wrappedPrivateKey, factor, ownerToken);
      unlocked = true;
      const rec = await buildRecovery(pkcs8);
      await setRecovery.mutateAsync({
        id,
        authToken,
        recoveryAuthToken: rec.recoveryAuthToken,
        recoveryWrapped: rec.recoveryWrapped,
      });
      setWords(await entropyToPhrase(rec.entropy));
      setMeta({ ...meta, hasRecovery: true });
      setRecPassword('');
      setAdding(false);
      armLock();
    } catch (err) {
      setError(
        unlocked
          ? friendlyError(err, 'Couldn’t add a recovery phrase. Try again.')
          : meta.method === 'password'
            ? 'Wrong password.'
            : 'Couldn’t confirm with that passkey.',
      );
    } finally {
      setBusy(false);
    }
  }

  if (ownerTokenB64 === null) {
    return (
      <Panel>
        <p className="flex items-center justify-center gap-3 text-muted">
          <Spinner /> Loading
        </p>
      </Panel>
    );
  }

  if (destroyed) {
    return (
      <Panel>
        <Status icon={FiTrash2} title="Inbox deleted">
          Everything was permanently removed.
        </Status>
        <div className="mt-8 flex justify-center">
          <Link href="/inbox" className={primaryBtn}>
            Create a new inbox
          </Link>
        </div>
      </Panel>
    );
  }

  if (!ownerToken || missing || (notice && !meta)) {
    const throttled = !!notice && !missing && !!ownerToken;
    return (
      <Panel>
        <Status
          icon={FiAlertTriangle}
          tone="danger"
          title={
            throttled
              ? 'Slow down a moment'
              : !ownerToken
                ? 'This private link is incomplete'
                : 'Inbox unavailable'
          }
        >
          {throttled
            ? notice
            : !ownerToken
              ? 'Use your full private link, including everything after the #.'
              : 'It has expired, was deleted, or the link is wrong.'}
        </Status>
      </Panel>
    );
  }

  if (!meta) {
    return (
      <Panel>
        <p className="flex items-center justify-center gap-3 text-muted">
          <Spinner /> Loading inbox
        </p>
      </Panel>
    );
  }

  if (!privateKey) {
    return (
      <Panel>
        <Status icon={FiLock} title="Unlock your inbox">
          {meta.submissions.length} encrypted message
          {meta.submissions.length === 1 ? '' : 's'} waiting. Opened on this
          device only.
        </Status>
        <form onSubmit={unlock} className="mt-8 space-y-6">
          {meta.method === 'password' ? (
            <div>
              <label htmlFor="pw" className="mb-3 block text-sm font-medium">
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
                className="w-full rounded-lg border border-line bg-bg px-4 py-3.5 transition-colors focus:border-brand focus:bg-surface"
              />
            </div>
          ) : (
            <p className="flex gap-3 rounded-lg bg-brand-soft p-3.5 text-sm text-brand">
              <FiKey className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              You’ll be asked to confirm with your passkey.
            </p>
          )}
          {error && (
            <p
              role="alert"
              className="pop flex items-start gap-3 rounded-lg bg-danger-soft p-3.5 text-sm text-danger"
            >
              <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || (meta.method === 'password' && !password)}
            className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:opacity-50"
          >
            {busy ? (
              <Spinner />
            ) : meta.method === 'password' ? (
              <FiUnlock aria-hidden="true" />
            ) : (
              <FiKey aria-hidden="true" />
            )}
            {busy ? 'Unlocking' : meta.method === 'password' ? 'Unlock' : 'Unlock with passkey'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm">
          <Link
            href="/inbox/recover"
            className="inline-flex min-h-11 items-center gap-2 text-muted hover:text-fg"
          >
            <FiLifeBuoy aria-hidden="true" /> Lost your password? Use recovery phrase
          </Link>
        </p>
      </Panel>
    );
  }

  return (
    <Panel wide>
      <div onPointerMove={armLock} onKeyDown={armLock} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Inbox</h1>
            <p className="mt-1 text-sm text-muted tabular-nums">
              {messages.length} of {meta.maxMessages} messages · until {fmt(meta.expiresAt)}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={refresh}
              disabled={busy}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-2 disabled:opacity-60"
            >
              <FiRefreshCw className={busy ? 'animate-spin' : ''} aria-hidden="true" /> Refresh
            </button>
            <button
              type="button"
              onClick={lock}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-2"
            >
              <FiLock aria-hidden="true" /> Lock
            </button>
          </div>
        </div>

        {notice && (
          <p
            role="alert"
            className="pop flex items-start gap-3 rounded-lg bg-danger-soft p-3.5 text-sm text-danger"
          >
            <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {notice}
          </p>
        )}

        <MessageList messages={messages} onDelete={remove} />

        {words && (
          <div className="pop space-y-3 rounded-xl border border-line p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <FiLifeBuoy className="text-brand" aria-hidden="true" /> Your recovery phrase
            </h2>
            <PhraseGrid words={words} />
          </div>
        )}

        {!meta.hasRecovery && !words && (
          <div className="rounded-xl border border-line p-5">
            {adding ? (
              <form onSubmit={addRecovery} className="space-y-4">
                <h2 className="flex items-center gap-2 font-semibold">
                  <FiLifeBuoy className="text-brand" aria-hidden="true" /> Add a recovery phrase
                </h2>
                {meta.method === 'password' ? (
                  <div>
                    <label htmlFor="rpw" className="mb-2 block text-sm text-muted">
                      Confirm your password
                    </label>
                    <input
                      id="rpw"
                      type="password"
                      value={recPassword}
                      onChange={(e) => setRecPassword(e.target.value)}
                      autoComplete="current-password"
                      autoFocus
                      required
                      className="w-full rounded-lg border border-line bg-bg px-4 py-3.5 transition-colors focus:border-brand focus:bg-surface"
                    />
                  </div>
                ) : (
                  <p className="text-sm text-muted">You’ll confirm with your passkey.</p>
                )}
                {error && (
                  <p role="alert" className="text-sm text-danger">
                    {error}
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={busy || (meta.method === 'password' && !recPassword)}
                    className="flex min-h-11 items-center gap-2 rounded-lg bg-brand px-5 text-sm font-semibold text-brand-fg hover:bg-brand-hover disabled:opacity-50"
                  >
                    {busy ? <Spinner /> : <FiLifeBuoy aria-hidden="true" />} Create phrase
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdding(false);
                      setError('');
                    }}
                    className="min-h-11 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-2"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted">
                  No recovery phrase yet. If you lose your link or password, this inbox is gone.
                </p>
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-2"
                >
                  <FiLifeBuoy aria-hidden="true" /> Add recovery phrase
                </button>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-xs text-muted">
          <span>
            Fingerprint <span className="font-mono">{fp}</span> · locks after 5 min idle
          </span>
          <button
            type="button"
            onClick={destroyInbox}
            className="flex min-h-9 items-center gap-1.5 font-medium text-danger hover:underline"
          >
            <FiTrash2 aria-hidden="true" /> Delete inbox
          </button>
        </div>
      </div>
    </Panel>
  );
}
