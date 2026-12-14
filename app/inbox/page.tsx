import type { Metadata } from 'next';
import Link from 'next/link';
import { FiKey, FiLock, FiSend, FiShield, FiUnlock } from 'react-icons/fi';
import CreateInbox from '@/components/inbox/CreateInbox';

export const metadata: Metadata = {
  title: 'Receive passwords securely: create a private encrypted inbox',
  description:
    'Ask someone for a password, API key or sensitive info and receive it end-to-end encrypted. Only you can open it, protected by your password or passkey. Free and open source.',
  alternates: { canonical: '/inbox' },
};

const STEPS = [
  {
    icon: FiLock,
    title: 'Lock an inbox',
    text: 'Pick a password or passkey. Your browser creates a key pair and locks the private key. We never see it.',
  },
  {
    icon: FiSend,
    title: 'They send you a secret',
    text: 'Share the send link. Their browser encrypts the message to your public key, so only you can open it.',
  },
  {
    icon: FiUnlock,
    title: 'Unlock and read',
    text: 'Open your private link, enter your password or use your passkey, and read it on your device.',
  },
];

const WHY = [
  {
    title: 'Two locks, not one',
    text: 'Reading needs your private link and your password or passkey. A stolen database or a stolen link alone is useless.',
  },
  {
    title: 'The sender can’t be tricked',
    text: 'The send link pins your key’s fingerprint. If anyone, including us, swapped the key, the sender’s browser refuses to send.',
  },
  {
    title: 'Passkey option',
    text: 'Use Face ID, Touch ID, Windows Hello or a security key as your lock. Nothing to type or remember.',
  },
  {
    title: 'Auto-locks',
    text: 'Your inbox locks itself after 5 minutes idle, and messages can be deleted at any time.',
  },
];

export default function InboxPage() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-start lg:gap-16 lg:py-16">
        <div className="lg:sticky lg:top-10">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
            <FiShield className="text-brand" aria-hidden="true" />
            Maximum security mode
          </p>
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
            Receive passwords securely. <span className="text-brand">Only you</span> can open them.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Need someone to send you a password, API key or sensitive file
            contents? Create a private inbox, lock it with a password or
            passkey, and share the link. Messages are encrypted to your key
            before they leave the sender’s device.
          </p>

          <ol className="mt-8 space-y-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="flex gap-4 rounded-xl border border-line bg-surface p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold">
                    {i + 1}. {title}
                  </p>
                  <p className="text-sm text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>

          <p className="mt-6 text-sm text-muted">
            Just need to <em>send</em> something?{' '}
            <Link href="/" className="font-medium text-brand underline">
              Create a one-time secret link
            </Link>
            .
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7">
          <CreateInbox />
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <FiKey className="text-brand" aria-hidden="true" /> Why it’s safer
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {WHY.map((w) => (
              <li key={w.title} className="rounded-xl bg-surface-2 p-5">
                <h3 className="font-semibold">{w.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{w.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted">
            Technical details and limits:{' '}
            <Link href="/security#inbox" className="font-medium text-brand underline">
              Security &amp; privacy
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
