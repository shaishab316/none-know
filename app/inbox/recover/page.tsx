'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  FiAlertTriangle,
  FiFileText,
  FiLifeBuoy,
  FiLock,
  FiRefreshCw,
  FiTrash2,
  FiUnlock,
} from 'react-icons/fi';
import { Panel, Status, primaryBtn } from '@/components/Panel';
import Spinner from '@/components/Spinner';
import MessageList, { fmt, type Msg } from '@/components/inbox/MessageList';
import { friendlyError } from '@/lib/errors';
import { trpc } from '@/utils/trpc';
import {
  deriveDeleteToken,
  deleteClaimProof,
  importPrivate,
  recoveryAuthToken,
  openMessages,
  unwrapPkcs8WithRecovery,
} from '@/lib/inbox-crypto';
import { INBOX_PAGE_SIZE } from '@/shared/dto/inbox.dto';
import { PHRASE_WORDS, phraseToEntropy, splitWords } from '@/lib/recovery-phrase';

type Recovered = Awaited<ReturnType<ReturnType<typeof trpc.inbox.recover.useMutation>['mutateAsync']>>;

export default function RecoverPage() {
  const recover = trpc.inbox.recover.useMutation();
  const pager = trpc.inbox.messages.useMutation();
  const del = trpc.inbox.deleteSubmission.useMutation();
  const destroy = trpc.inbox.destroy.useMutation();
  const deleteChallenge = trpc.inbox.deleteChallenge.useMutation();
  const claimDelete = trpc.inbox.claimDelete.useMutation();

  const [text, setText] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [data, setData] = useState<Recovered | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [page, setPage] = useState(0);
  const [pageLoading, setPageLoading] = useState(false);
  const [destroyed, setDestroyed] = useState(false);
  // Kept only while this page is open; never stored.
  const session = useRef<{ key: CryptoKey; token: string; deleteToken: string } | null>(null);

  const count = splitWords(text).length;

  /** One page of messages, newest first. The recovery token is the auth. */
  async function loadPage(id: string, key: CryptoKey, token: string, p: number) {
    const res = await pager.mutateAsync({ id, authToken: token, page: p });
    const out: Msg[] = await openMessages(key, res.items, id);
    setMessages(out);
    setPage(p);
    setData((d) => (d ? { ...d, count: res.total } : d));
  }

  async function goPage(p: number) {
    const s = session.current;
    if (!s || !data || pageLoading) return;
    setPageLoading(true);
    setNotice('');
    try {
      await loadPage(data.id, s.key, s.token, p);
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t load that page. Check your connection.'));
    } finally {
      setPageLoading(false);
    }
  }

  /** Read the saved .txt on this device. It is never uploaded anywhere. */
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 10_000) return setError('That file is too large to be a recovery phrase.');
    setError('');
    setText(await file.text());
    setFileName(file.name);
  }

  function lock() {
    session.current = null;
    setData(null);
    setMessages([]);
    setPage(0);
    setText('');
    setFileName('');
  }

  async function open(entropy: Uint8Array<ArrayBuffer>) {
    const token = await recoveryAuthToken(entropy);
    const d = await recover.mutateAsync({ recoveryAuthToken: token });
    const pkcs8 = await unwrapPkcs8WithRecovery(d.recoveryWrapped, entropy);
    const key = await importPrivate(pkcs8);
    const deleteToken = await deriveDeleteToken(pkcs8);
    session.current = { key, token, deleteToken };
    setData(d);
    await loadPage(d.id, key, token, 0);
    if (!d.deletable) void enableDelete(d.id, key, token, deleteToken);
  }

  /** Older inboxes have no delete token yet: prove we hold the key, then store one. */
  async function enableDelete(id: string, key: CryptoKey, authToken: string, deleteToken: string) {
    try {
      const { ephemeralPublicKey } = await deleteChallenge.mutateAsync({ id, authToken });
      if (!ephemeralPublicKey) return;
      const proof = await deleteClaimProof(key, ephemeralPublicKey, id);
      await claimDelete.mutateAsync({ id, authToken, proof, deleteToken });
    } catch {
      /* deleting stays off; the server explains if they try */
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const entropy = await phraseToEntropy(text);
      if (!entropy) {
        setError(
          count === PHRASE_WORDS
            ? 'One of the words is misspelled or out of order.'
            : `Enter all ${PHRASE_WORDS} words. You have ${count}.`,
        );
        return;
      }
      await open(entropy);
      setText('');
      setFileName('');
    } catch (err) {
      setError(friendlyError(err, 'No inbox matches these words. Check them and try again.'));
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    const s = session.current;
    if (!s || busy) return;
    setBusy(true);
    setNotice('');
    try {
      const d = await recover.mutateAsync({ recoveryAuthToken: s.token });
      setData(d);
      await loadPage(d.id, s.key, s.token, page);
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t refresh. Check your connection.'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(mid: string) {
    const s = session.current;
    if (!s || !data) return;
    setNotice('');
    try {
      await del.mutateAsync({ id: data.id, deleteToken: s.deleteToken, submissionId: mid });
      setMessages((m) => m.filter((x) => x.id !== mid));
      // Refill this page from the next one (or step back if it is now empty).
      const lastPage = Math.max(0, Math.ceil((data.count - 1) / INBOX_PAGE_SIZE) - 1);
      await loadPage(data.id, s.key, s.token, Math.min(page, lastPage)).catch(() => {});
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t delete that message. Try again.'));
    }
  }

  async function destroyInbox() {
    const s = session.current;
    if (!s || !data) return;
    if (!window.confirm('Permanently delete this inbox and all its messages?')) return;
    try {
      await destroy.mutateAsync({ id: data.id, deleteToken: s.deleteToken });
      lock();
      setDestroyed(true);
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t delete the inbox. Try again.'));
    }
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

  if (!data) {
    return (
      <Panel>
        <Status icon={FiLifeBuoy} title="Recover your inbox">
          Choose your saved recovery file, or type the 24 words. Everything is opened on
          this device.
        </Status>
        <form onSubmit={onSubmit} className="mt-8 space-y-6">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <label htmlFor="phrase" className="text-sm font-medium">
                Recovery phrase
              </label>
              <span
                className={`text-xs tabular-nums ${count === PHRASE_WORDS ? 'text-brand' : 'text-muted'}`}
              >
                {count} / {PHRASE_WORDS}
              </span>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept=".txt,text/plain"
              onChange={onFile}
              className="sr-only"
              aria-label="Recovery phrase file"
              tabIndex={-1}
            />
            {fileName ? (
              <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-line bg-bg px-4 text-sm">
                <span className="flex min-w-0 items-center gap-2.5">
                  <FiFileText className="shrink-0 text-brand" aria-hidden="true" />
                  <span className="truncate">{fileName}</span>
                  <span className="shrink-0 text-muted">{count} words</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setText('');
                    setFileName('');
                  }}
                  className="min-h-11 shrink-0 font-medium text-muted hover:text-fg"
                >
                  Remove
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="mb-3 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-line text-sm font-medium hover:bg-surface-2"
                >
                  <FiFileText aria-hidden="true" /> Choose recovery file (.txt)
                </button>
                <textarea
                  id="phrase"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={4}
                  autoFocus
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="Or type the 24 words"
                  className="w-full resize-none rounded-lg border border-line bg-bg px-4 py-3.5 font-mono text-sm leading-relaxed transition-colors focus:border-brand focus:bg-surface"
                />
              </>
            )}
          </div>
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
            disabled={busy || count === 0}
            className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:opacity-50"
          >
            {busy ? <Spinner /> : <FiUnlock aria-hidden="true" />}
            {busy ? 'Recovering' : 'Recover inbox'}
          </button>
        </form>
      </Panel>
    );
  }

  return (
    <Panel wide>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Recovered inbox</h1>
            <p className="mt-1 text-sm text-muted tabular-nums">
              {data.count.toLocaleString()} of {data.maxMessages.toLocaleString()} messages · until{' '}
              {fmt(data.expiresAt)}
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
              <FiLock aria-hidden="true" /> Close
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

        <MessageList
          messages={messages}
          onDelete={remove}
          pager={{
            page,
            pageSize: INBOX_PAGE_SIZE,
            total: data.count,
            loading: pageLoading,
            onPage: goPage,
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6 text-xs text-muted">
          <span>Opened with your recovery phrase. Nothing is saved on this device.</span>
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
