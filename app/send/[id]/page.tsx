'use client';

import { use, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Turnstile } from '@marsidev/react-turnstile';
import { FiAlertTriangle, FiCheckCircle, FiLock, FiShield } from 'react-icons/fi';
import { trpc } from '@/utils/trpc';
import { encryptToInbox, fingerprint } from '@/lib/inbox-crypto';

const MAX_CHARS = 20_000;

const subscribe = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
const getHash = () => window.location.hash.replace(/^#/, '');
const getServerHash = () => null;

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
        {children}
      </div>
    </main>
  );
}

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
      <Shell>
        <p className="text-center text-muted">Loading…</p>
      </Shell>
    );
  }

  if (info.error || !publicKey) {
    return (
      <Shell>
        <div className="text-center">
          <h1 className="text-xl font-semibold">This inbox isn’t available</h1>
          <p className="mt-2 text-muted">It has expired, been closed, or the link is wrong.</p>
        </div>
      </Shell>
    );
  }

  if (!fp) {
    return (
      <Shell>
        <p className="text-center text-muted">Verifying…</p>
      </Shell>
    );
  }

  const status: 'verified' | 'mismatch' | 'unverified' = !pinned
    ? 'unverified'
    : pinned === fp.full
      ? 'verified'
      : 'mismatch';

  if (status === 'mismatch') {
    return (
      <Shell>
        <div className="text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
            <FiAlertTriangle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold">Security check failed</h1>
          <p className="mt-2 text-muted">
            The encryption key for this inbox doesn’t match the one in your
            link, so it may have been tampered with.{' '}
            <strong>Don’t send anything.</strong> Ask the owner for a fresh
            link.
          </p>
        </div>
      </Shell>
    );
  }

  if (sent) {
    return (
      <Shell>
        <div className="text-center">
          <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
            <FiCheckCircle className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-semibold">Sent securely</h1>
          <p className="mt-2 text-muted">
            Your message was encrypted on your device. Only the inbox owner can
            open it. Not even NoneKnow can read it.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-12 items-center rounded-lg border border-line px-5 font-medium hover:bg-surface-2"
          >
            Share your own secret link
          </Link>
        </div>
      </Shell>
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !captcha || !publicKey) return;
    setBusy(true);
    setError('');
    try {
      const { ephemeralPublicKey, cipher } = await encryptToInbox(text.trim(), publicKey, id);
      await submit.mutateAsync({ id, ephemeralPublicKey, cipher, captchaToken: captcha });
      setText('');
      setSent(true);
    } catch {
      setCaptcha('');
      setError('Couldn’t send. The inbox may be full or expired. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Shell>
      <h1 className="text-xl font-semibold">Send a secure message</h1>
      <p className="mt-1 text-sm text-muted">
        Only the person who gave you this link can read what you write.
      </p>

      <p
        className={`mt-4 flex items-start gap-2 rounded-lg p-3 text-sm ${
          status === 'verified' ? 'bg-brand-soft text-brand' : 'bg-danger-soft text-danger'
        }`}
      >
        <FiShield className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          {status === 'verified' ? (
            <>
              Verified: the key matches your link. Fingerprint{' '}
              <span className="font-mono">{fp.short}</span>
            </>
          ) : (
            <>
              Not verified: this link has no fingerprint, so we can’t prove the
              key is genuine. Fingerprint{' '}
              <span className="font-mono">{fp.short}</span>. Confirm it with the
              owner before sending anything sensitive.
            </>
          )}
        </span>
      </p>

      <form onSubmit={onSubmit} className="mt-5 space-y-5">
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label htmlFor="msg" className="text-sm font-medium">
              Your message
            </label>
            <span className="text-xs text-muted">
              {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
            </span>
          </div>
          <textarea
            id="msg"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_CHARS}
            rows={6}
            required
            autoFocus
            spellCheck={false}
            autoComplete="off"
            placeholder="Write the password, key or note…"
            className="w-full resize-y rounded-lg border border-line bg-surface px-3.5 py-3 text-[15px]"
          />
        </div>

        <Turnstile
          siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY as string}
          options={{ appearance: 'interaction-only', size: 'flexible' }}
          onSuccess={setCaptcha}
          onExpire={() => setCaptcha('')}
          onError={() => setCaptcha('')}
        />

        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !text.trim() || !captcha}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiLock aria-hidden="true" />
          {busy ? 'Encrypting…' : 'Encrypt & send'}
        </button>
      </form>
    </Shell>
  );
}
