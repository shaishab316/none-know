'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  FiAlertTriangle,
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
import { decryptFromInbox, recoveryAuthToken, unwrapWithRecovery } from '@/lib/inbox-crypto';
import { PHRASE_WORDS, phraseToEntropy, splitWords } from '@/lib/recovery-phrase';

type Recovered = Awaited<ReturnType<ReturnType<typeof trpc.inbox.recover.useMutation>['mutateAsync']>>;

export default function RecoverPage() {
  const recover = trpc.inbox.recover.useMutation();
  const del = trpc.inbox.deleteSubmission.useMutation();
  const destroy = trpc.inbox.destroy.useMutation();

  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [data, setData] = useState<Recovered | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [destroyed, setDestroyed] = useState(false);
  // Kept only while this page is open; never stored.
  const session = useRef<{ key: CryptoKey; token: string } | null>(null);

  const count = splitWords(text).length;

  async function decryptAll(d: Recovered, key: CryptoKey) {
    const out = await Promise.all(
      d.submissions.map(async (s) => {
        let t: string | null = null;
        try {
          t = await decryptFromInbox(key, s.ephemeralPublicKey, s.cipher, d.id);
        } catch {
          /* shown as unreadable */
        }
        return { id: s.id, text: t, at: String(s.createdAt) };
      }),
    );
    setMessages(out.reverse());
  }

  function lock() {
    session.current = null;
    setData(null);
    setMessages([]);
    setText('');
  }

  async function open(entropy: Uint8Array<ArrayBuffer>) {
    const token = await recoveryAuthToken(entropy);
    const d = await recover.mutateAsync({ recoveryAuthToken: token });
    const key = await unwrapWithRecovery(d.recoveryWrapped, entropy);
    session.current = { key, token };
    setData(d);
    await decryptAll(d, key);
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
      await decryptAll(d, s.key);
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
      await del.mutateAsync({ id: data.id, authToken: s.token, submissionId: mid });
      setMessages((m) => m.filter((x) => x.id !== mid));
    } catch (err) {
      setNotice(friendlyError(err, 'Couldn’t delete that message. Try again.'));
    }
  }

  async function destroyInbox() {
    const s = session.current;
    if (!s || !data) return;
    if (!window.confirm('Permanently delete this inbox and all its messages?')) return;
    try {
      await destroy.mutateAsync({ id: data.id, authToken: s.token });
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
          Enter your 24-word recovery phrase. Everything is opened on this device.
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
            <textarea
              id="phrase"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={5}
              autoFocus
              required
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="word1 word2 word3 …"
              className="w-full resize-none rounded-lg border border-line bg-bg px-4 py-3.5 font-mono text-sm leading-relaxed transition-colors focus:border-brand focus:bg-surface"
            />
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
              {messages.length} of {data.maxMessages} messages · until {fmt(data.expiresAt)}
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

        <MessageList messages={messages} onDelete={remove} />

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
