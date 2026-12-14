'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Turnstile } from '@marsidev/react-turnstile';
import RotatingQr from './RotatingQr';
import { FiCheck, FiCopy, FiLock, FiAlertTriangle } from 'react-icons/fi';
import { trpc } from '@/utils/trpc';
import { encryptForSharing } from '@/lib/crypto-client';

const MAX_CHARS = 20_000;

const EXPIRY = [
  { label: '5 min', minutes: 5 },
  { label: '1 hour', minutes: 60 },
  { label: '1 day', minutes: 60 * 24 },
  { label: '7 days', minutes: 60 * 24 * 7 },
] as const;

const VIEWS = [
  { label: '1 view', value: 1, hint: 'Burns after reading' },
  { label: '3 views', value: 3 },
  { label: '10 views', value: 10 },
] as const;

function Chips<T extends number>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: ReadonlyArray<{ label: string; value: T }>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-3 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ring)] ${
              value === o.value
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-line bg-surface hover:bg-surface-2'
            }`}
          >
            <input
              type="radio"
              name={legend}
              className="sr-only"
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function CreateForm() {
  const [text, setText] = useState('');
  const [maxView, setMaxView] = useState<number>(1);
  const [minutes, setMinutes] = useState<number>(60 * 24);
  const [captchaToken, setCaptchaToken] = useState('');
  const [error, setError] = useState('');
  const [key, setKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const create = trpc.message.create.useMutation();

  const link = create.data
    ? `${window.location.origin}/read/${create.data.id}#${key}`
    : '';

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !captchaToken) return;
    setError('');
    try {
      const { cipher, key } = await encryptForSharing(text.trim());
      await create.mutateAsync({
        cipher,
        captchaToken,
        maxView,
        expiresInMinutes: minutes,
      });
      setKey(key);
      setText('');
    } catch {
      // A Turnstile token is single-use, so force a fresh check on retry.
      setCaptchaToken('');
      setError(
        'Something went wrong. Please check your connection and try again.',
      );
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('Copy failed. Select the link and copy it manually.');
    }
  }

  function reset() {
    create.reset();
    setKey('');
    setText('');
    setCaptchaToken('');
    setError('');
    setShowQr(false);
  }

  if (create.data) {
    const expires = new Date(create.data.ttl).toLocaleString([], {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    return (
      <div className="space-y-6" aria-live="polite">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <FiCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-lg font-semibold">Your secret link is ready</h2>
            <p className="text-sm text-muted">
              Encrypted in your browser. Copy it and send it to your recipient.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            readOnly
            value={link}
            aria-label="Secret link"
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 rounded-lg border border-line bg-surface-2 px-3 py-3 font-mono text-sm"
          />
          <button
            type="button"
            onClick={copy}
            className="flex min-h-12 items-center gap-2 rounded-lg bg-brand px-5 font-semibold text-brand-fg hover:bg-brand-hover"
          >
            {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="flex gap-3 rounded-lg bg-danger-soft p-3 text-sm text-danger">
          <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Don’t open this link yourself. It would use up a view. Anyone who
            has the full link can read the message.
          </p>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setShowQr((v) => !v)}
            aria-expanded={showQr}
            className="w-full rounded-lg border border-line py-3 text-sm font-medium hover:bg-surface-2"
          >
            {showQr ? 'Hide QR code' : 'Show QR code (share to a phone)'}
          </button>
          {showQr && (
            <div className="mt-4">
              <RotatingQr link={link} messageId={create.data.id} />
            </div>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-surface-2 p-3">
            <dt className="text-muted">Views allowed</dt>
            <dd className="font-semibold">{create.data.maxView}</dd>
          </div>
          <div className="rounded-lg bg-surface-2 p-3">
            <dt className="text-muted">Destroyed by</dt>
            <dd className="font-semibold">{expires}</dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={reset}
          className="w-full rounded-lg border border-line py-3 text-sm font-medium hover:bg-surface-2"
        >
          Create another message
        </button>
      </div>
    );
  }

  const busy = create.isPending;

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <label htmlFor="secret" className="text-sm font-medium">
            Your secret
          </label>
          <span
            className={`text-xs ${text.length > MAX_CHARS * 0.9 ? 'text-danger' : 'text-muted'}`}
          >
            {text.length.toLocaleString()} / {MAX_CHARS.toLocaleString()}
          </span>
        </div>
        <textarea
          id="secret"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX_CHARS}
          rows={6}
          required
          autoFocus
          spellCheck={false}
          autoComplete="off"
          placeholder="Paste a password, API key or private note…"
          className="w-full resize-y rounded-lg border border-line bg-surface px-3.5 py-3 text-[15px] placeholder:text-muted/70"
        />
      </div>

      <Chips
        legend="Destroy after"
        options={VIEWS}
        value={maxView}
        onChange={setMaxView}
      />
      <Chips
        legend="Or when this time passes"
        options={EXPIRY.map((e) => ({ label: e.label, value: e.minutes }))}
        value={minutes}
        onChange={setMinutes}
      />

      <Turnstile
        siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY as string}
        options={{ appearance: 'interaction-only', size: 'flexible' }}
        onSuccess={setCaptchaToken}
        onExpire={() => setCaptchaToken('')}
        onError={() => setCaptchaToken('')}
      />

      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft p-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div>
        <button
          type="submit"
          disabled={busy || !text.trim() || !captchaToken}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-brand-fg transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiLock aria-hidden="true" />
          {busy
            ? 'Encrypting…'
            : !captchaToken && text.trim()
              ? 'Verifying you’re human…'
              : 'Create secret link'}
        </button>
        <p className="mt-3 text-center text-xs text-muted">
          Encrypted in your browser before sending. We never see your message
          or the key.{' '}
          <Link href="/how-it-works" className="underline hover:text-fg">
            How?
          </Link>
        </p>
      </div>
    </form>
  );
}
