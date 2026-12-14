'use client';

import { useState } from 'react';
import { Turnstile } from '@marsidev/react-turnstile';
import { FiAlertTriangle, FiKey, FiLock, FiRefreshCw } from 'react-icons/fi';
import { trpc } from '@/utils/trpc';
import CopyField from '@/components/CopyField';
import {
  PBKDF2_ITERATIONS,
  createOwnerKeys,
  deriveAuthToken,
  estimateBits,
  fingerprint,
  generatePassword,
  passwordFactor,
  randomBytes,
  toB64,
  wrapPrivateKey,
} from '@/lib/inbox-crypto';
import { createPasskeyFactor, passkeysSupported } from '@/lib/passkey';
import { MIN_PASSWORD_LENGTH } from '@/shared/dto/inbox.dto';

const EXPIRY = [
  { label: '1 day', value: 60 * 24 },
  { label: '7 days', value: 60 * 24 * 7 },
  { label: '30 days', value: 60 * 24 * 30 },
];
const LIMITS = [1, 5, 10];

type Result = { sendLink: string; manageLink: string; short: string; expiresAt: string };

function Segmented({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { label: string; value: number }[];
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-3 gap-2">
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

export default function CreateInbox() {
  const [method, setMethod] = useState<'password' | 'passkey'>('password');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [expires, setExpires] = useState(60 * 24 * 7);
  const [limit, setLimit] = useState(5);
  const [captcha, setCaptcha] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [supportsPasskey] = useState(passkeysSupported);

  const create = trpc.inbox.create.useMutation();

  const bits = estimateBits(password);
  const strength =
    bits >= 70
      ? { t: 'Strong', c: 'bg-brand', w: '100%' }
      : bits >= 50
        ? { t: 'Good', c: 'bg-amber-500', w: '66%' }
        : { t: 'Weak', c: 'bg-danger', w: '33%' };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (method === 'password') {
      if (password.length < MIN_PASSWORD_LENGTH) {
        return setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
      }
      if (password !== confirm) return setError('The passwords don’t match.');
    }
    if (!captcha) return setError('Please wait for the human check to finish.');

    try {
      setBusy('Generating keys…');
      const { publicKey, pkcs8, ownerToken } = await createOwnerKeys();

      let factor: Uint8Array<ArrayBuffer>;
      let credentialId: string | undefined;
      let salt: Uint8Array<ArrayBuffer>;
      if (method === 'password') {
        salt = randomBytes(16);
        setBusy('Strengthening your password…');
        factor = await passwordFactor(password, salt, PBKDF2_ITERATIONS);
      } else {
        salt = randomBytes(32);
        setBusy('Waiting for your passkey…');
        const pk = await createPasskeyFactor(salt);
        factor = pk.factor;
        credentialId = pk.credentialId;
      }

      setBusy('Locking your private key…');
      const wrappedPrivateKey = await wrapPrivateKey(pkcs8, factor, ownerToken);
      const authToken = await deriveAuthToken(ownerToken);

      setBusy('Creating inbox…');
      const { id, expiresAt } = await create.mutateAsync({
        publicKey,
        wrappedPrivateKey,
        method,
        salt: toB64(salt),
        iterations: PBKDF2_ITERATIONS,
        credentialId,
        authToken,
        expiresInMinutes: expires,
        maxMessages: limit,
        captchaToken: captcha,
      });

      const fp = await fingerprint(publicKey);
      const origin = window.location.origin;
      setResult({
        sendLink: `${origin}/send/${id}#${fp.full}`,
        manageLink: `${origin}/inbox/${id}#${toB64(ownerToken)}`,
        short: fp.short,
        expiresAt: String(expiresAt),
      });
      setPassword('');
      setConfirm('');
    } catch (err) {
      setCaptcha('');
      setError(
        err instanceof Error && /passkey|support|cancel/i.test(err.message)
          ? err.message
          : 'Something went wrong. Please try again.',
      );
    } finally {
      setBusy('');
    }
  }

  if (result) {
    return (
      <div className="space-y-7" aria-live="polite">
        <div>
          <h2 className="text-lg font-semibold">Your secure inbox is ready</h2>
          <p className="text-sm text-muted">
            Open until{' '}
            {new Date(result.expiresAt).toLocaleString([], {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
            .
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold">1. Send this link to the person</h3>
          <p className="text-sm text-muted">
            They can write a message that only you can read. It’s safe to share
            in any chat.
          </p>
          <CopyField label="Send link" value={result.sendLink} />
        </div>

        <div className="space-y-2">
          <h3 className="font-semibold">2. Keep this private link</h3>
          <p className="text-sm text-muted">
            It’s the first half of your lock. <strong>Don’t share it.</strong>{' '}
            Save it in a password manager.
          </p>
          <CopyField label="Private manage link" value={result.manageLink} />
        </div>

        <div className="flex gap-3 rounded-lg bg-danger-soft p-3 text-sm text-danger">
          <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            To read messages you need <strong>both</strong> the private link and
            your {method === 'password' ? 'password' : 'passkey'}. We can’t
            recover either. Lose one and the messages are gone for good.
          </p>
        </div>

        <p className="text-xs text-muted">
          Key fingerprint (to verify out loud if you like):{' '}
          <span className="font-mono">{result.short}</span>
        </p>

        <button
          type="button"
          onClick={() => {
            setResult(null);
            create.reset();
            setCaptcha('');
          }}
          className="w-full rounded-lg border border-line py-3 text-sm font-medium hover:bg-surface-2"
        >
          Create another inbox
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Lock it with</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { v: 'password', label: 'Password', Icon: FiLock, ok: true },
              { v: 'passkey', label: 'Passkey', Icon: FiKey, ok: supportsPasskey },
            ] as const
          ).map(({ v, label, Icon, ok }) => (
            <label
              key={v}
              className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ring)] ${
                ok ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
              } ${method === v ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-surface hover:bg-surface-2'}`}
            >
              <input
                type="radio"
                name="method"
                className="sr-only"
                disabled={!ok}
                checked={method === v}
                onChange={() => setMethod(v)}
              />
              <Icon aria-hidden="true" /> {label}
              {!ok && <span className="text-xs">(not supported here)</span>}
            </label>
          ))}
        </div>
      </fieldset>

      {method === 'password' ? (
        <div className="space-y-3">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="pw" className="text-sm font-medium">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  const p = generatePassword();
                  setPassword(p);
                  setConfirm(p);
                  setShow(true);
                }}
                className="flex items-center gap-1 text-xs font-medium text-brand underline"
              >
                <FiRefreshCw aria-hidden="true" /> Generate a strong one
              </button>
            </div>
            <input
              id="pw"
              type={show ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              required
              className="w-full rounded-lg border border-line bg-surface px-3.5 py-3"
            />
            {password && (
              <div className="mt-2">
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <div className={`h-full ${strength.c}`} style={{ width: strength.w }} />
                </div>
                <p className="mt-1 text-xs text-muted">
                  {strength.t}. Min. {MIN_PASSWORD_LENGTH} characters; longer is better.
                </p>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="pw2" className="mb-2 block text-sm font-medium">
              Confirm password
            </label>
            <input
              id="pw2"
              type={show ? 'text' : 'password'}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
              className="w-full rounded-lg border border-line bg-surface px-3.5 py-3"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            Show password
          </label>
        </div>
      ) : (
        <p className="rounded-lg bg-brand-soft p-3 text-sm text-brand">
          Your device will create a passkey. You’ll be asked to confirm twice
          (Face ID, fingerprint or PIN). The passkey becomes the key to your
          inbox and never leaves your device.
        </p>
      )}

      <Segmented legend="Inbox stays open for" options={EXPIRY} value={expires} onChange={setExpires} />
      <Segmented
        legend="Accept up to"
        options={LIMITS.map((n) => ({ label: `${n} message${n > 1 ? 's' : ''}`, value: n }))}
        value={limit}
        onChange={setLimit}
      />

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
        disabled={!!busy || !captcha}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-brand-fg transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        <FiLock aria-hidden="true" />
        {busy || 'Create secure inbox'}
      </button>
    </form>
  );
}
