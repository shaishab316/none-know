import type { Metadata } from 'next';
import Link from 'next/link';
import { FiArrowRight, FiLock, FiSend, FiUnlock } from 'react-icons/fi';
import CreateInbox from '@/components/inbox/CreateInbox';

export const metadata: Metadata = {
  title: 'Receive passwords securely: create a private encrypted inbox',
  description:
    'Ask someone for a password, API key or sensitive info and receive it end-to-end encrypted. Only you can open it, protected by your password or passkey. Free and open source.',
  alternates: { canonical: '/inbox' },
};

const STEPS = [
  { icon: FiLock, title: 'Lock', text: 'Pick a password or passkey.' },
  { icon: FiSend, title: 'Share', text: 'Send the link. They write, encrypted to your key.' },
  { icon: FiUnlock, title: 'Unlock', text: 'Read it on your device. Nobody else can.' },
];

export default function InboxPage() {
  return (
    <section className="mx-auto grid max-w-5xl gap-14 px-5 pb-8 pt-14 sm:px-8 lg:grid-cols-[1fr_26rem] lg:gap-20 lg:pt-24">
      <div>
        <h1
          className="rise text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          Receive a password only you can open.
        </h1>
        <p
          className="rise mt-6 max-w-md text-lg leading-relaxed text-muted"
          style={{ '--i': 1 } as React.CSSProperties}
        >
          A private inbox for clients and teammates. Locked by your password or
          passkey.
        </p>

        <ol className="mt-10 space-y-5">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li
              key={title}
              className="rise flex items-center gap-4"
              style={{ '--i': i + 2 } as React.CSSProperties}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p>
                <span className="font-medium">{title}.</span>{' '}
                <span className="text-muted">{text}</span>
              </p>
            </li>
          ))}
        </ol>

        <p
          className="rise mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm"
          style={{ '--i': 5 } as React.CSSProperties}
        >
          <Link href="/" className="group inline-flex items-center gap-2 font-medium text-brand">
            Just sending? Use a one-time link
            <FiArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
          <Link
            href="/security#inbox"
            className="text-muted underline-offset-4 hover:text-fg hover:underline"
          >
            How it’s protected
          </Link>
        </p>
      </div>

      <div
        className="rise self-start rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
        style={{ '--i': 2 } as React.CSSProperties}
      >
        <CreateInbox />
      </div>
    </section>
  );
}
