'use client';

import { useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';
import dynamic from 'next/dynamic';
import { FiAlertTriangle, FiCheck, FiClock, FiCopy, FiEye, FiLock, FiSmartphone } from 'react-icons/fi';
import Limits from './Limits';
import ServerView from './ServerView';
import { toFields } from '@/lib/request-log';
import { MAX_EXPIRY_MINUTES, MAX_VIEWS } from '@/shared/dto/message.dto';
import Spinner from './Spinner';
import { trpc } from '@/utils/trpc';
import { encryptForSharing } from '@/lib/crypto-client';
import { MAX_MESSAGE_BYTES, byteLength, formatBytes } from '@/lib/limits';
import { friendlyError } from '@/lib/errors';


// The QR library is only needed if the user asks for a QR code.
const RotatingQr = dynamic(() => import('./RotatingQr'), { ssr: false });

export default function CreateForm() {
  const [text, setText] = useState('');
  const [maxView, setMaxView] = useState<number>(1);
  const [minutes, setMinutes] = useState<number | null>(60 * 24);
  const [captchaToken, setCaptchaToken] = useState('');
  const [error, setError] = useState('');
  const [key, setKey] = useState('');
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const create = trpc.message.create.useMutation();
  const bytes = byteLength(text);
  const tooLong = bytes > MAX_MESSAGE_BYTES;
  // What the request will look like, built from the current inputs.
  const preview = {
    path: 'message.create',
    fields: toFields({
      cipher: 'x'.repeat(Math.ceil(((bytes || 1) + 28) * 4 / 3)),
      maxView,
      expiresInMinutes: minutes ?? 0,
      captchaToken: 'x',
    }),
  };
  const stays = [
    'Your message text',
    'The decryption key. It lives only in the link, after the #.',
  ];

  const link = create.data
    ? `${window.location.origin}/read/${create.data.id}#${key}`
    : '';

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || !captchaToken || tooLong || minutes === null) return;
    setError('');
    try {
      const { cipher, key } = await encryptForSharing(text);
      await create.mutateAsync({
        cipher,
        captchaToken,
        maxView,
        expiresInMinutes: minutes,
      });
      setKey(key);
      setText('');
    } catch (err) {
      // A Turnstile token is single-use, so force a fresh check on retry.
      setCaptchaToken('');
      setError(
        friendlyError(
          err,
          'Something went wrong. Please check your connection and try again.',
        ),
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
      <div className="pop space-y-8" aria-live="polite">
        <div className="flex items-center gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-fg">
            <FiCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Link ready</h2>
            <p className="text-sm text-muted">Send it to one person. Don’t open it yourself.</p>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            readOnly
            value={link}
            aria-label="Secret link"
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 rounded-lg border border-line bg-surface-2 px-3.5 py-3 font-mono text-[13px]"
          />
          <button
            type="button"
            onClick={copy}
            className="flex min-h-12 min-w-28 items-center justify-center gap-2 rounded-lg bg-brand px-4 font-semibold text-brand-fg hover:bg-brand-hover"
          >
            {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <ul className="space-y-3 text-sm">
          <li className="flex items-center gap-3">
            <FiEye className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            {create.data.maxView === 1
              ? 'Can be opened once'
              : `Can be opened ${create.data.maxView} times`}
          </li>
          <li className="flex items-center gap-3">
            <FiClock className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            Deleted by {expires}
          </li>
        </ul>

        <div>
          <button
            type="button"
            onClick={() => setShowQr((v) => !v)}
            aria-expanded={showQr}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-line text-sm font-medium hover:bg-surface-2"
          >
            <FiSmartphone aria-hidden="true" />
            {showQr ? 'Hide QR code' : 'Send to a phone with a QR code'}
          </button>
          {showQr && (
            <div className="pop mt-6">
              <RotatingQr link={link} messageId={create.data.id} />
            </div>
          )}
        </div>

        <ServerView preview={preview} stays={stays} />

        <button
          type="button"
          onClick={reset}
          className="min-h-12 w-full text-sm font-medium text-muted hover:text-fg"
        >
          Create another
        </button>
      </div>
    );
  }

  const busy = create.isPending;

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <div data-tour="secret">
        <div className="mb-3 flex items-baseline justify-between">
          <label htmlFor="secret" className="text-sm font-medium">
            Your secret
          </label>
          <span
            className={`text-xs tabular-nums ${tooLong ? 'font-medium text-danger' : bytes > MAX_MESSAGE_BYTES * 0.9 ? 'text-danger' : 'text-muted'}`}
          >
            {formatBytes(bytes)} / {formatBytes(MAX_MESSAGE_BYTES)}
          </span>
        </div>
        <textarea
          id="secret"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          aria-invalid={tooLong}
          aria-describedby={tooLong ? 'secret-limit' : undefined}
          required
          autoFocus
          spellCheck={false}
          autoComplete="off"
          placeholder="Paste a password, key or note"
          className="w-full resize-y rounded-lg border border-line bg-bg px-4 py-3.5 text-[15px] transition-colors placeholder:text-muted/70 focus:border-brand focus:bg-surface"
        />
      </div>

      {tooLong && (
        <p id="secret-limit" role="alert" className="-mt-4 flex items-start gap-3 text-sm text-danger">
          <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Too long by {formatBytes(bytes - MAX_MESSAGE_BYTES)}. The limit is {formatBytes(MAX_MESSAGE_BYTES)}. Split it into several links.
        </p>
      )}

      <div data-tour="limits">
      <Limits
        lead="Delete after"
        noun={['view', 'views']}
        count={maxView}
        onCount={setMaxView}
        countMax={MAX_VIEWS}
        initialMinutes={60 * 24}
        minMinutes={1}
        maxMinutes={MAX_EXPIRY_MINUTES}
        onMinutes={setMinutes}
      />
      </div>

      <Turnstile
        siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY as string}
        options={{ appearance: 'interaction-only', size: 'flexible' }}
        onSuccess={setCaptchaToken}
        onExpire={() => setCaptchaToken('')}
        onError={() => setCaptchaToken('')}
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

      <ServerView preview={preview} stays={stays} />

      <button
        type="submit"
        data-tour="create"
        disabled={busy || !text.trim() || !captchaToken || tooLong || minutes === null}
        className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? <Spinner /> : <FiLock aria-hidden="true" />}
        {busy
          ? 'Encrypting'
          : !captchaToken && text.trim()
            ? 'Checking browser'
            : 'Create secret link'}
      </button>
    </form>
  );
}
