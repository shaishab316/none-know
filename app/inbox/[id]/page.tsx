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
  FiEye,
  FiEyeOff,
  FiFileText,
  FiKey,
  FiLifeBuoy,
  FiLock,
  FiRefreshCw,
  FiSend,
  FiTrash2,
  FiUnlock,
} from 'react-icons/fi';
import InboxMenu, { menuRow } from '@/components/inbox/InboxMenu';
import { timeLeft, useNow } from '@/lib/time';
import MessageList, { fmt, type Msg } from '@/components/inbox/MessageList';
import NotifyToggle from '@/components/inbox/NotifyToggle';
import PhraseDownload from '@/components/inbox/PhraseDownload';
import { entropyToPhrase } from '@/lib/recovery-phrase';
import { Panel, Status, primaryBtn } from '@/components/Panel';
import Spinner from '@/components/Spinner';
import { friendlyError } from '@/lib/errors';
import { trpc } from '@/utils/trpc';
import {
  buildRecovery,
  deriveAuthToken,
  fingerprint,
  fromB64,
  passwordFactor,
  unwrapPkcs8,
  importPrivate,
  deriveDeleteToken,
  deleteClaimProof,
  openMessages,
} from '@/lib/inbox-crypto';
import { INBOX_PAGE_SIZE } from '@/shared/dto/inbox.dto';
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
  deletable: boolean;
  pushAvailable: boolean;
  pushEndpoints: string[];
  publicKey: string;
  expiresAt: Date | string;
  maxMessages: number;
  count: number;
};

export default function OwnerInboxPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const ownerTokenB64 = useSyncExternalStore(subscribe, getHash, getServerHash);

  const open = trpc.inbox.open.useMutation();
  const pager = trpc.inbox.messages.useMutation();
  const del = trpc.inbox.deleteSubmission.useMutation();
  const destroy = trpc.inbox.destroy.useMutation();
  const deleteChallenge = trpc.inbox.deleteChallenge.useMutation();
  const claimDelete = trpc.inbox.claimDelete.useMutation();

  const [authToken, setAuthToken] = useState('');
  const [meta, setMeta] = useState<OpenedInbox | null>(null);
  const [missing, setMissing] = useState(false);
  const [privateKey, setPrivateKey] = useState<CryptoKey | null>(null);
  const [deleteToken, setDeleteToken] = useState('');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [pageLoading, setPageLoading] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fp, setFp] = useState('');
  const [sendLink, setSendLink] = useState('');
  const [showPw, setShowPw] = useState(false);
  const now = useNow();
  const setRecovery = trpc.inbox.setRecovery.useMutation();
  const [adding, setAdding] = useState(false);
  const [recPassword, setRecPassword] = useState('');
  const [words, setWords] = useState<string[] | null>(null);
  const [destroyed, setDestroyed] = useState(false);
  const [notice, setNotice] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [linkBlocked, setLinkBlocked] = useState(false);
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
        const f = await fingerprint(data.publicKey);
        setFp(f.short);
        setSendLink(`${window.location.origin}/send/${id}#${f.full}`);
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
    setDeleteToken('');
    setMessages([]);
    setPage(0);
    setTotal(0);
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

  /** One page of messages, newest first. Decrypted here. */
  async function loadPage(key: CryptoKey, token: string, p: number) {
    const res = await pager.mutateAsync({ id, authToken: token, page: p });
    const out: Msg[] = await openMessages(key, res.items, id);
    setMessages(out);
    setPage(p);
    setTotal(res.total);
    setMeta((m) => (m ? { ...m, count: res.total } : m));
  }

  async function goPage(p: number) {
    if (!privateKey || pageLoading) return;
    setPageLoading(true);
    setNotice('');
    try {
      await loadPage(privateKey, authToken, p);
      armLock();
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t load that page. Check your connection.'));
    } finally {
      setPageLoading(false);
    }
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
      const pkcs8 = await unwrapPkcs8(meta.wrappedPrivateKey, factor, ownerToken);
      const key = await importPrivate(pkcs8);
      const dt = await deriveDeleteToken(pkcs8);
      setDeleteToken(dt);
      setPrivateKey(key);
      setPassword('');
      await loadPage(key, authToken, 0);
      armLock();
      if (!meta.deletable) void enableDelete(key, dt);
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

  /** Older inboxes have no delete token yet: prove we hold the key, then store one. */
  async function enableDelete(key: CryptoKey, dt: string) {
    try {
      const { ephemeralPublicKey } = await deleteChallenge.mutateAsync({ id, authToken });
      if (ephemeralPublicKey) {
        const proof = await deleteClaimProof(key, ephemeralPublicKey, id);
        await claimDelete.mutateAsync({ id, authToken, proof, deleteToken: dt });
      }
      setMeta((m) => (m ? { ...m, deletable: true } : m));
    } catch {
      /* deleting stays off; the server explains if they try */
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(sendLink);
      setLinkCopied(true);
      setLinkBlocked(false);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      setLinkBlocked(true); // clipboard blocked: show it so it can be selected
    }
  }

  async function refresh() {
    if (!privateKey) return;
    setBusy(true);
    setNotice('');
    try {
      const data = await open.mutateAsync({ id, authToken });
      setMeta(data);
      await loadPage(privateKey, authToken, page);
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
      await del.mutateAsync({ id, deleteToken, submissionId: mid });
      setMessages((m) => m.filter((x) => x.id !== mid));
      // Refill this page from the next one (or step back if it is now empty).
      const lastPage = Math.max(0, Math.ceil((total - 1) / INBOX_PAGE_SIZE) - 1);
      if (privateKey) {
        await loadPage(privateKey, authToken, Math.min(page, lastPage)).catch(() => {});
      }
      armLock();
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t delete that message. Try again.'));
    }
  }

  async function destroyInbox() {
    if (!window.confirm('Permanently delete this inbox and all its messages?')) return;
    try {
      await destroy.mutateAsync({ id, deleteToken });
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
          {meta.count.toLocaleString()} encrypted message
          {meta.count === 1 ? '' : 's'} waiting. Opened on this device only.
        </Status>
        <form onSubmit={unlock} className="mt-8 space-y-6">
          {meta.method === 'password' ? (
            <div>
              <label htmlFor="pw" className="mb-2 block text-sm font-medium">
                Password
              </label>
              <div className="relative">
                <input
                  id="pw"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  autoFocus
                  required
                  className="w-full rounded-lg border border-line bg-bg py-3.5 pl-4 pr-12 transition-colors focus:border-brand focus:bg-surface"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  aria-pressed={showPw}
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-muted hover:text-fg"
                >
                  {showPw ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
                </button>
              </div>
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
            <FiLifeBuoy aria-hidden="true" /> Lost your password? Use recovery file
          </Link>
        </p>
      </Panel>
    );
  }

  return (
    <Panel wide>
      <div onPointerMove={armLock} onKeyDown={armLock} className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight">Inbox</h1>
            <p className="mt-1 text-sm text-muted tabular-nums">
              {meta.count >= meta.maxMessages ? (
                <span className="font-medium text-danger">Full</span>
              ) : (
                <>
                  {meta.count.toLocaleString()} of {meta.maxMessages.toLocaleString()} messages
                </>
              )}
              {' · '}
              <span title={fmt(meta.expiresAt)}>expires in {timeLeft(meta.expiresAt, now)}</span>
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            {sendLink && (
              <button
                type="button"
                onClick={copyLink}
                className="flex min-h-11 items-center gap-2 rounded-lg bg-brand px-3.5 text-sm font-semibold text-brand-fg hover:bg-brand-hover"
              >
                {linkCopied ? <FiCheck aria-hidden="true" /> : <FiSend aria-hidden="true" />}
                <span aria-live="polite" className={linkCopied ? '' : 'sr-only sm:not-sr-only'}>
                  {linkCopied ? 'Copied' : 'Send link'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={refresh}
              disabled={busy}
              aria-label="Refresh"
              title="Refresh"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-line hover:bg-surface-2 disabled:opacity-60"
            >
              <FiRefreshCw className={busy ? 'animate-spin' : ''} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={lock}
              aria-label="Lock"
              title="Lock"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-line hover:bg-surface-2"
            >
              <FiLock aria-hidden="true" />
            </button>
            <InboxMenu>
              {(close) => (
                <>
                  {meta.pushAvailable && (
                    <NotifyToggle
                      id={id}
                      authToken={authToken}
                      serverEndpoints={meta.pushEndpoints}
                      variant="row"
                    />
                  )}
                  {!meta.hasRecovery && !words && (
                    <button
                      type="button"
                      onClick={() => {
                        setAdding(true);
                        close();
                      }}
                      className={menuRow}
                    >
                      <FiFileText className="text-muted" aria-hidden="true" /> Add recovery file
                    </button>
                  )}
                  <div className="px-4 py-3 text-xs text-muted">
                    Fingerprint
                    <span className="mt-1 block font-mono text-fg">{fp}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      destroyInbox();
                    }}
                    className={`${menuRow} text-danger hover:bg-danger-soft`}
                  >
                    <FiTrash2 aria-hidden="true" /> Delete inbox
                  </button>
                </>
              )}
            </InboxMenu>
          </div>
        </div>

        {linkBlocked && (
          <input
            readOnly
            value={sendLink}
            aria-label="Send link"
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border border-line bg-surface-2 px-3 py-2.5 font-mono text-xs"
          />
        )}

        {notice && (
          <p
            role="alert"
            className="pop flex items-start gap-3 rounded-lg bg-danger-soft p-3.5 text-sm text-danger"
          >
            <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {notice}
          </p>
        )}

        {words && (
          <div className="pop space-y-3 rounded-xl border border-line p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <FiFileText className="text-brand" aria-hidden="true" /> Your recovery file
            </h2>
            <PhraseDownload words={words} label={fp} />
            <button
              type="button"
              onClick={() => setWords(null)}
              className="min-h-11 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-2"
            >
              Done
            </button>
          </div>
        )}

        {adding && !words && (
          <form onSubmit={addRecovery} className="pop space-y-4 rounded-xl border border-line p-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <FiFileText className="text-brand" aria-hidden="true" /> Add a recovery file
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
                {busy ? <Spinner /> : <FiFileText aria-hidden="true" />} Create file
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
        )}

        <MessageList
          messages={messages}
          onDelete={remove}
          pager={{ page, pageSize: INBOX_PAGE_SIZE, total, loading: pageLoading, onPage: goPage }}
        />
      </div>
    </Panel>
  );
}
