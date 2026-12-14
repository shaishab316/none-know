import type { Metadata } from 'next';
import Link from 'next/link';
import { FiArrowRight } from 'react-icons/fi';
import CreateInbox from '@/components/inbox/CreateInbox';

export const metadata: Metadata = {
  title: 'Receive passwords securely: create a private encrypted inbox',
  description:
    'Ask someone for a password, API key or sensitive info and receive it end-to-end encrypted. Only you can open it, protected by your password or passkey. Free and open source.',
  alternates: { canonical: '/inbox' },
};

export default function InboxPage() {
  return (
    <section className="mx-auto grid max-w-5xl gap-14 px-5 pb-8 pt-14 sm:px-8 lg:grid-cols-[1fr_26rem] lg:items-center lg:gap-20 lg:pt-24">
      <div>
        <h1
          className="rise text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl"
          style={{ '--i': 0 } as React.CSSProperties}
        >
          Receive a secret only you can open.
        </h1>
        <p
          className="rise mt-6 max-w-md text-lg leading-relaxed text-muted"
          style={{ '--i': 1 } as React.CSSProperties}
        >
          Make an inbox, share its link, and unlock it with your password or
          passkey.
        </p>
        <p className="rise mt-10" style={{ '--i': 2 } as React.CSSProperties}>
          <Link
            href="/"
            className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand"
          >
            Just sending? Use a one-time link
            <FiArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </p>
      </div>

      <div
        className="rise rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
        style={{ '--i': 2 } as React.CSSProperties}
      >
        <CreateInbox />
      </div>
    </section>
  );
}
