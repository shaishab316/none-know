'use client';

import { use, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Turnstile } from '@marsidev/react-turnstile';
import { FiAlertTriangle, FiCheck, FiGlobe, FiLock, FiSlash } from 'react-icons/fi';
import KeyBadge from '@/components/inbox/KeyBadge';
import { Panel, Status, ghostBtn, primaryBtn } from '@/components/Panel';
import Spinner from '@/components/Spinner';
import TermsCheck from '@/components/TermsCheck';
import { CheckGroup } from '@/components/CheckRow';
import FocusField from '@/components/FocusField';
import { MAX_INBOX_CHARS, MAX_SENDER_NAME } from '@/lib/limits';
import { friendlyError } from '@/lib/errors';
import { trpc } from '@/utils/trpc';
import { cleanName, encryptToInbox, fingerprint, packMessage } from '@/lib/inbox-crypto';

/** The sender's name is remembered on this device only, for the next message. */
const NAME_KEY = 'noneknow.senderName';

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
  const [name, setName] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [agree, setAgree] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once after hydration
      if (saved) setName(saved);
    } catch {
      /* storage blocked */
    }
  }, []);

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
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setCaptcha('');
            }}
            className={primaryBtn}
          >
            Send another
          </button>
          <Link href="/" className={ghostBtn}>
            Share your own secret
          </Link>
        </div>
      </Panel>
    );
  }

  const chars = text.length;
  const tooLong = chars > MAX_INBOX_CHARS;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !captcha || !publicKey || tooLong || !agree) return;
    setBusy(true);
    setError('');
    try {
      const who = cleanName(name, MAX_SENDER_NAME);
      const { ephemeralPublicKey, cipher } = await encryptToInbox(
        packMessage(text, who),
        publicKey,
        id,
      );
      await submit.mutateAsync({ id, ephemeralPublicKey, cipher, captchaToken: captcha });
      try {
        if (who) localStorage.setItem(NAME_KEY, who);
        else localStorage.removeItem(NAME_KEY);
      } catch {
        /* storage blocked */
      }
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
        Encrypted on your device. Only the owner can read it.
      </p>

      <div className="mt-5">
        <KeyBadge verified={status === 'verified'} fingerprint={fp.short} />
      </div>

      <form onSubmit={onSubmit} className="mt-5 space-y-5">
        <div>
          <label htmlFor="sender-name" className="mb-2 block text-sm font-medium">
            Your name <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="sender-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_SENDER_NAME}
            autoComplete="name"
            placeholder="So they know who it’s from"
            className="min-h-12 w-full rounded-lg border border-line bg-bg px-4 text-[15px] outline-none transition-colors placeholder:text-muted/70 focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand/30"
          />
          <p className="mt-1.5 text-xs text-muted">
            Encrypted with your message. Remembered on this device for next time.
          </p>
        </div>

        <div>
          <FocusField
            id="msg"
            label="Your message"
            value={text}
            onChange={setText}
            placeholder="Write the password, key or note"
            invalid={tooLong}
            maxLength={MAX_INBOX_CHARS}
            meta={
              <span className={tooLong ? 'font-medium text-danger' : 'text-muted'}>
                {chars.toLocaleString()} / {MAX_INBOX_CHARS.toLocaleString()}
              </span>
            }
          />
          {tooLong && (
            <p role="alert" className="mt-3 text-sm text-danger">
              Too long by {(chars - MAX_INBOX_CHARS).toLocaleString()} characters. Send it in
              parts.
            </p>
          )}
          <p className="mt-2 flex items-start gap-2 text-xs text-muted">
            <FiGlobe className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            The owner will see the IP address you send from. Only they can read it.
          </p>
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

        <CheckGroup>
          <TermsCheck checked={agree} onChange={setAgree} />
        </CheckGroup>

        <button
          type="submit"
          disabled={busy || !text.trim() || !captcha || tooLong || !agree}
          className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? <Spinner /> : <FiLock aria-hidden="true" />}
          {busy ? 'Encrypting' : 'Encrypt and send'}
        </button>
      </form>
    </Panel>
  );
}
