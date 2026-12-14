import type { Metadata } from 'next';
import Link from 'next/link';
import { FiKey, FiShare2, FiTrash2, FiLock, FiEyeOff, FiUserX } from 'react-icons/fi';
import Faq from '@/components/Faq';

export const metadata: Metadata = {
  title: 'How NoneKnow works: zero-knowledge, self-destructing messages',
  description:
    'Learn how NoneKnow encrypts your message in the browser with AES-256-GCM, keeps the key in the URL fragment, and deletes the data after reading.',
  alternates: { canonical: '/how-it-works' },
};

const STEPS = [
  {
    icon: FiKey,
    title: 'Your browser encrypts the message',
    text: 'When you press “Create secret link”, your browser generates a random 256-bit key and encrypts the message with AES-256-GCM using the standard Web Crypto API. This happens before any network request.',
  },
  {
    icon: FiShare2,
    title: 'The key stays in the link’s # fragment',
    text: 'Only the unreadable ciphertext is uploaded. The key is appended to the link after a # (for example /read/abc#key). Browsers never include the fragment in requests, so our servers, logs and database never contain it.',
  },
  {
    icon: FiLock,
    title: 'The recipient decrypts locally',
    text: 'Opening the link shows a “Reveal message” button. Only when they click it does their browser fetch the ciphertext and decrypt it on their device with the key from the fragment.',
  },
  {
    icon: FiTrash2,
    title: 'The data is destroyed',
    text: 'Each reveal is counted atomically on the server. When the view limit is hit, or the expiry passes (5 minutes to 30 days), the ciphertext is deleted permanently.',
  },
];

const BENEFITS = [
  { icon: FiEyeOff, title: 'Database leak? Nothing to read', text: 'Stored data is ciphertext without keys. A breach reveals nothing useful.' },
  { icon: FiTrash2, title: 'No copies left in chat history', text: 'Slack, email and WhatsApp keep messages for years. A one-time link doesn’t.' },
  { icon: FiUserX, title: 'No account, no profile', text: 'There is nobody to track. No sign-up, no cookies.' },
];

export default function HowItWorksPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        How NoneKnow works
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        NoneKnow is built so that you don’t have to trust us. We can’t read your
        messages, because we never receive the key.
      </p>

      <ol className="mt-10 space-y-4">
        {STEPS.map(({ icon: Icon, title, text }, i) => (
          <li key={title} className="flex gap-4 rounded-2xl border border-line bg-surface p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-semibold">
                {i + 1}. {title}
              </h2>
              <p className="mt-1 leading-relaxed text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="mt-14 text-2xl font-bold tracking-tight">Why use it</h2>
      <ul className="mt-6 grid gap-4 sm:grid-cols-3">
        {BENEFITS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-2xl border border-line bg-surface p-5">
            <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
            <h3 className="mt-3 font-semibold">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-14 rounded-2xl bg-brand-soft p-6">
        <h2 className="text-lg font-semibold">Verify it yourself</h2>
        <p className="mt-1 text-muted">
          Open your browser’s Network tab while creating a message. You’ll see
          only ciphertext leave your device. The code is open source, and our{' '}
          <Link href="/security" className="font-medium text-brand underline">
            security page
          </Link>{' '}
          lists exactly what we store and the limits of this model.
        </p>
      </div>

      <h2 className="mb-6 mt-14 text-2xl font-bold tracking-tight">FAQ</h2>
      <Faq />

      <div className="mt-12 text-center">
        <Link
          href="/"
          className="inline-flex min-h-14 items-center rounded-xl bg-brand px-8 text-base font-semibold text-brand-fg hover:bg-brand-hover"
        >
          Create a secret link, free
        </Link>
      </div>
    </main>
  );
}
