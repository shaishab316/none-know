'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Turnstile } from '@marsidev/react-turnstile';
import { FiAlertTriangle, FiCheck, FiChevronRight, FiEye, FiEyeOff, FiFileText, FiKey, FiLifeBuoy, FiLock, FiRefreshCw, FiSend } from 'react-icons/fi';
import Segmented from '@/components/Segmented';
import Limits from '@/components/Limits';
import TermsCheck from '@/components/TermsCheck';
import { CheckGroup, CheckRow } from '@/components/CheckRow';
import { MAX_EXPIRY_MINUTES } from '@/shared/dto/message.dto';
import { MAX_INBOX_MESSAGES } from '@/shared/dto/inbox.dto';
import Spinner from '@/components/Spinner';
import { trpc } from '@/utils/trpc';
import ActionRow from '@/components/inbox/ActionRow';
import NotifyToggle from '@/components/inbox/NotifyToggle';
import { DownloadButton } from '@/components/inbox/PhraseDownload';
import { Fingerprint } from '@/components/inbox/KeyBadge';
import { entropyToPhrase } from '@/lib/recovery-phrase';
import {
  PBKDF2_ITERATIONS,
  buildRecovery,
  createOwnerKeys,
  deriveAuthToken,
  deriveDeleteToken,
  estimateBits,
  fingerprint,
  generatePassword,
  passwordFactor,
  randomBytes,
  toB64,
  wrapPrivateKey,
} from '@/lib/inbox-crypto';
import { friendlyError } from '@/lib/errors';
import { createPasskeyFactor, passkeysSupported } from '@/lib/passkey';
import { MIN_PASSWORD_LENGTH } from '@/shared/dto/inbox.dto';

const noopSubscribe = () => () => {};
const NO_ENDPOINTS: string[] = [];

type Result = {
  id: string;
  authToken: string;
  sendLink: string;
  manageLink: string;
  short: string;
  expiresAt: string;
  words: string[] | null;
};

export default function CreateInbox() {
  const [method, setMethod] = useState<'password' | 'passkey'>('password');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [expires, setExpires] = useState<number | null>(60 * 24 * 7);
  const [limit, setLimit] = useState(5);
  const [captcha, setCaptcha] = useState('');
  const [agree, setAgree] = useState(true);
  const [withPhrase, setWithPhrase] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  // false on the server and during hydration, then the real answer: no mismatch.
  const supportsPasskey = useSyncExternalStore(noopSubscribe, passkeysSupported, () => false);

  const create = trpc.inbox.create.useMutation();

  const bits = estimateBits(password);
  const strength =
    bits >= 70
      ? { t: 'Strong', c: 'bg-brand', w: '100%' }
      : bits >= 50
        ? { t: 'Good', c: 'bg-amber-600', w: '66%' }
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
    if (expires === null) return setError('Fix the inbox lifetime first.');
    if (!agree) return setError('Please accept the Terms to continue.');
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
      const deleteToken = await deriveDeleteToken(pkcs8);

      // A second, independent way back in: 24 words that wrap their own copy of the key.
      const recovery = withPhrase ? await buildRecovery(pkcs8) : null;

      setBusy('Creating inbox…');
      const { id, expiresAt } = await create.mutateAsync({
        publicKey,
        wrappedPrivateKey,
        method,
        salt: toB64(salt),
        iterations: PBKDF2_ITERATIONS,
        credentialId,
        authToken,
        deleteToken,
        expiresInMinutes: expires,
        maxMessages: limit,
        captchaToken: captcha,
        ...(recovery
          ? {
              recoveryAuthToken: recovery.recoveryAuthToken,
              recoveryWrapped: recovery.recoveryWrapped,
            }
          : {}),
      });

      const fp = await fingerprint(publicKey);
      const origin = window.location.origin;
      setResult({
        id,
        authToken,
        sendLink: `${origin}/send/${id}#${fp.full}`,
        manageLink: `${origin}/inbox/${id}#${toB64(ownerToken)}`,
        short: fp.short,
        expiresAt: String(expiresAt),
        words: recovery ? await entropyToPhrase(recovery.entropy) : null,
      });
      setPassword('');
      setConfirm('');
    } catch (err) {
      setCaptcha('');
      setError(
        err instanceof Error && /passkey|support|cancel/i.test(err.message)
          ? err.message
          : friendlyError(err, 'Something went wrong. Please try again.'),
      );
    } finally {
      setBusy('');
    }
  }

  if (result) {
    const label = method === 'password' ? 'password' : 'passkey';
    return (
      <div className="pop space-y-6" aria-live="polite">
        <div className="flex items-center gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-brand-fg">
            <FiCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Inbox ready</h2>
            <p className="text-sm text-muted">
              Open until{' '}
              {new Date(result.expiresAt).toLocaleString([], {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
          </div>
        </div>

        <section className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-wider text-muted">Share</h3>
          <ActionRow
            icon={FiSend}
            title="Send link"
            hint="Give it to the sender"
            copyValue={result.sendLink}
          />
        </section>

        <section className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-wider text-muted">Keep safe</h3>
          <ActionRow
            icon={FiKey}
            title="Private link"
            hint="Opens your inbox"
            copyValue={result.manageLink}
          />
          {result.words && (
            <ActionRow
              icon={FiFileText}
              title="Recovery file"
              hint="Backup if you lose access"
              action={<DownloadButton words={result.words} label={result.short} />}
            />
          )}
        </section>

        <NotifyToggle
          id={result.id}
          authToken={result.authToken}
          serverEndpoints={NO_ENDPOINTS}
          manageUrl={result.manageLink}
        />

        {!result.words && (
          <p className="text-sm text-muted">
            No recovery file: if you lose the private link or your {label}, this
            inbox can’t be recovered.
          </p>
        )}

        <details className="group text-sm text-muted">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 hover:text-fg">
            <FiChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden="true" />
            Key fingerprint
          </summary>
          <div className="pb-2 pl-6">
            <Fingerprint value={result.short} />
          </div>
        </details>

        <button
          type="button"
          onClick={() => {
            setResult(null);
            create.reset();
            setCaptcha('');
          }}
          className="min-h-12 w-full text-sm font-medium text-muted hover:text-fg"
        >
          Create another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {supportsPasskey && (
        <Segmented
          legend="Lock it with"
          options={[
            { label: 'Password', value: 'password' as const },
            { label: 'Passkey', value: 'passkey' as const },
          ]}
          value={method}
          onChange={setMethod}
        />
      )}

      <div data-tour="secret">
      {method === 'password' ? (
        <div className="space-y-5">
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
                className="flex min-h-9 items-center gap-1.5 text-sm font-medium text-brand hover:text-brand-hover"
              >
                <FiRefreshCw className="h-4 w-4" aria-hidden="true" /> Generate
              </button>
            </div>
            <div className="relative">
              <input
                id="pw"
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={MIN_PASSWORD_LENGTH}
                required
                className="w-full rounded-lg border border-line bg-bg py-3.5 pl-4 pr-12 transition-colors focus:border-brand focus:bg-surface"
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? 'Hide password' : 'Show password'}
                aria-pressed={show}
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-muted hover:text-fg"
              >
                {show ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
              </button>
            </div>
            {password && (
              <div className="mt-3">
                <div className="h-1 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className={`h-full transition-all duration-300 ${strength.c}`}
                    style={{ width: strength.w }}
                  />
                </div>
                <p className="mt-2 text-xs text-muted">
                  {strength.t}. At least {MIN_PASSWORD_LENGTH} characters.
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
              className="w-full rounded-lg border border-line bg-bg px-4 py-3.5 transition-colors focus:border-brand focus:bg-surface"
            />
          </div>
        </div>
      ) : (
        <p className="flex gap-3 rounded-lg bg-brand-soft p-3.5 text-sm text-brand">
          <FiKey className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Your device will ask you to confirm twice. The passkey never leaves
            it.
          </span>
        </p>
      )}
      </div>

      <div data-tour="limits">
      <Limits
        lead="Close after"
        noun={['message', 'messages']}
        count={limit}
        onCount={setLimit}
        countMax={MAX_INBOX_MESSAGES}
        initialMinutes={60 * 24 * 7}
        minMinutes={60}
        maxMinutes={MAX_EXPIRY_MINUTES}
        onMinutes={setExpires}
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
        <p
          role="alert"
          className="pop flex items-start gap-3 rounded-lg bg-danger-soft p-3.5 text-sm text-danger"
        >
          <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <CheckGroup>
        <CheckRow checked={withPhrase} onChange={setWithPhrase}>
          Add a recovery file
        </CheckRow>
        <TermsCheck checked={agree} onChange={setAgree} />
      </CheckGroup>

      <button
        type="submit"
        data-tour="create"
        disabled={!!busy || !captcha || expires === null || !agree}
        className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? <Spinner /> : <FiLock aria-hidden="true" />}
        {busy || 'Create inbox'}
      </button>

      <p className="text-center text-sm">
        <Link
          href="/inbox/recover"
          className="inline-flex min-h-11 items-center gap-2 text-muted hover:text-fg"
        >
          <FiLifeBuoy aria-hidden="true" /> Lost your link? Recover your inbox
        </Link>
      </p>
    </form>
  );
}
