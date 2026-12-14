'use client';

import { use, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Turnstile } from '@marsidev/react-turnstile';
import { FiAlertTriangle, FiCheck, FiLock, FiShield, FiSlash } from 'react-icons/fi';
import { Panel, Status, ghostBtn } from '@/components/Panel';
import Spinner from '@/components/Spinner';
import ServerView from '@/components/ServerView';
import { toFields } from '@/lib/request-log';
import { MAX_MESSAGE_BYTES, byteLength, formatBytes } from '@/lib/limits';
import { friendlyError } from '@/lib/errors';
import { trpc } from '@/utils/trpc';
import { encryptToInbox, fingerprint } from '@/lib/inbox-crypto';

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
const getHash = () => window.location.hash.replace(/^#/, '');
const getServerHash = () => null;

export default function SendPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const pinned = useSyncExternalStore(subscribe, getHash, getServerHash);

  const info = trpc.inbox.info.useQuery({ id }, { retry: false, refetchOnWindowFocus: false });
  const submit = trpc.inbox.submit.useMutation();

  const [fp, setFp] = useState<{ full: string; short: string } | null>(null);
  const [text, setText] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const publicKey = info.data?.publicKey;
  useEffect(() => {
    if (!publicKey) return;
    let live = true;
    fingerprint(publicKey).then((f) => {
      if (live) setFp(f);
    });
    return () => {
      live = false;
    };
  }, [publicKey]);

  if (info.isLoading || pinned === null) {
    return (
      <Panel>
        <p className="flex items-center justify-center gap-3 text-muted">
          <Spinner /> Checking the inbox
        </p>
      </Panel>
    );
  }

  if (info.error || !publicKey) {
    return (
      <Panel>
        <Status icon={FiSlash} tone="danger" title="Inbox unavailable">
          It has expired, been closed, or the link is wrong.
        </Status>
      </Panel>
    );
  }

  if (!fp) {
    return (
      <Panel>
        <p className="flex items-center justify-center gap-3 text-muted">
          <Spinner /> Verifying the key
        </p>
      </Panel>
    );
  }

  const status: 'verified' | 'mismatch' | 'unverified' = !pinned
    ? 'unverified'
    : pinned === fp.full
      ? 'verified'
      : 'mismatch';

  if (status === 'mismatch') {
    return (
      <Panel>
        <Status icon={FiAlertTriangle} tone="danger" title="Security check failed">
          The key for this inbox doesn’t match your link, so it may have been
          tampered with. <strong>Don’t send anything.</strong> Ask the owner
          for a new link.
        </Status>
      </Panel>
    );
  }

  if (sent) {
    return (
      <Panel>
        <Status icon={FiCheck} title="Sent">
          Encrypted on your device. Only the inbox owner can open it.
        </Status>
        <div className="mt-8 flex justify-center">
          <Link href="/" className={ghostBtn}>
            Share your own secret link
          </Link>
        </div>
      </Panel>
    );
  }

  const bytes = byteLength(text);
  const preview = {
    path: 'inbox.submit',
    fields: toFields({
      id,
      ephemeralPublicKey: 'x'.repeat(87),
      cipher: 'x'.repeat(Math.ceil(((bytes || 1) + 28) * 4 / 3)),
      captchaToken: 'x',
    }),
  };
  const tooLong = bytes > MAX_MESSAGE_BYTES;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !captcha || !publicKey || tooLong) return;
    setBusy(true);
    setError('');
    try {
      const { ephemeralPublicKey, cipher } = await encryptToInbox(text, publicKey, id);
      await submit.mutateAsync({ id, ephemeralPublicKey, cipher, captchaToken: captcha });
      setText('');
      setSent(true);
    } catch (err) {
      setCaptcha('');
      setError(
        friendlyError(
          err,
          'Couldn’t send. The inbox may be full or expired.',
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel>
      <h1 className="text-xl font-semibold tracking-tight">Send a secure message</h1>
      <p className="mt-2 text-sm text-muted">
        Only the person who gave you this link can read it.
      </p>

      <p
        className={`mt-6 flex items-start gap-3 rounded-lg p-3.5 text-sm ${
          status === 'verified' ? 'bg-brand-soft text-brand' : 'bg-danger-soft text-danger'
        }`}
      >
        {status === 'verified' ? (
          <FiShield className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>
          {status === 'verified' ? (
            <>
              Key verified. Fingerprint <span className="font-mono">{fp.short}</span>
            </>
          ) : (
            <>
              Key not verified. Fingerprint <span className="font-mono">{fp.short}</span>.
              Confirm it with the owner before sending anything sensitive.
            </>
          )}
        </span>
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-8">
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <label htmlFor="msg" className="text-sm font-medium">
              Your message
            </label>
            <span
              className={`text-xs tabular-nums ${tooLong ? 'font-medium text-danger' : 'text-muted'}`}
            >
              {formatBytes(bytes)} / {formatBytes(MAX_MESSAGE_BYTES)}
            </span>
          </div>
          <textarea
            id="msg"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            required
            autoFocus
            spellCheck={false}
            autoComplete="off"
            aria-invalid={tooLong}
            placeholder="Write the password, key or note"
            className="w-full resize-y rounded-lg border border-line bg-bg px-4 py-3.5 text-[15px] transition-colors placeholder:text-muted/70 focus:border-brand focus:bg-surface"
          />
          {tooLong && (
            <p role="alert" className="mt-3 text-sm text-danger">
              Too long by {formatBytes(bytes - MAX_MESSAGE_BYTES)}. Send it in parts.
            </p>
          )}
        </div>

        <Turnstile
          siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY as string}
          options={{ appearance: 'interaction-only', size: 'flexible' }}
          onSuccess={setCaptcha}
          onExpire={() => setCaptcha('')}
          onError={() => setCaptcha('')}
        />

        {error && (
          <p
            role="alert"
            className="pop flex items-start gap-3 rounded-lg bg-danger-soft p-3.5 text-sm text-danger"
          >
            <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}

        <ServerView
          preview={preview}
          stays={['Your message text', 'A name or account. There is none.']}
        />

        <button
          type="submit"
          disabled={busy || !text.trim() || !captcha || tooLong}
          className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? <Spinner /> : <FiLock aria-hidden="true" />}
          {busy ? 'Encrypting' : 'Encrypt and send'}
        </button>
      </form>
    </Panel>
  );
}
