import type { Metadata } from 'next';
import Link from 'next/link';
import { FiKey, FiLock, FiShare2, FiTrash2 } from 'react-icons/fi';

export const metadata: Metadata = {
  title: 'How NoneKnow works: zero-knowledge, self-destructing messages',
  description:
    'Learn how NoneKnow encrypts your message in the browser with AES-256-GCM, keeps the key in the URL fragment, and deletes the data after reading.',
  alternates: { canonical: '/how-it-works' },
};

const STEPS = [
  {
    icon: FiKey,
    title: 'Encrypted in your browser',
    text: 'A random 256-bit key encrypts your message with AES-256-GCM before any network request.',
  },
  {
    icon: FiShare2,
    title: 'The key stays in the link',
    text: 'Only ciphertext is uploaded. The key sits after the # in the link, which browsers never send to a server.',
  },
  {
    icon: FiLock,
    title: 'Decrypted on their device',
    text: 'The recipient clicks Reveal, their browser fetches the ciphertext and unlocks it locally.',
  },
  {
    icon: FiTrash2,
    title: 'Then it is deleted',
    text: 'At the view limit or the expiry (5 minutes to 30 days), the ciphertext is erased.',
  },
];

export default function HowItWorksPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 pb-8 pt-14 sm:px-8 lg:pt-20">
      <h1 className="rise text-balance text-4xl font-semibold leading-tight tracking-tight">
        How it works
      </h1>
      <p
        className="rise mt-5 text-lg leading-relaxed text-muted"
        style={{ '--i': 1 } as React.CSSProperties}
      >
        We never receive the key, so we can’t read your message.
      </p>

      <ol className="mt-14 space-y-10">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li
            key={title}
            className="rise flex gap-5"
            style={{ '--i': i + 2 } as React.CSSProperties}
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1.5 leading-relaxed text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-14 text-muted">
        Don’t take our word for it: watch the Network tab while you create a
        link. Only ciphertext leaves your device.{' '}
        <Link href="/security" className="font-medium text-brand hover:underline">
          What we store
        </Link>
      </p>

      <div className="mt-14">
        <Link
          href="/"
          className="inline-flex min-h-14 items-center rounded-xl bg-brand px-8 text-base font-semibold text-brand-fg hover:bg-brand-hover"
        >
          Create a secret link
        </Link>
      </div>
    </main>
  );
}
