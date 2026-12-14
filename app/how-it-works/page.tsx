import type { Metadata } from 'next';
import Link from 'next/link';
import FlowDiagram, { type Step } from '@/components/FlowDiagram';

export const metadata: Metadata = {
  title: 'How NoneKnow works: zero-knowledge, self-destructing messages',
  description:
    'Learn how NoneKnow encrypts your message in the browser with AES-256-GCM, keeps the key in the URL fragment, and deletes the data after reading.',
  alternates: { canonical: '/how-it-works' },
};

const SEND: Step[] = [
  { from: 0, to: 0, title: 'Encrypt', detail: 'Your browser makes a random key and encrypts the message (AES-256-GCM).' },
  { from: 0, to: 1, title: 'Upload', detail: 'Only the ciphertext, the view limit and the expiry are sent.' },
  { from: 0, to: 2, title: 'Share the link', detail: 'The link is /read/ID#KEY. You send it through any chat or email.', outside: true },
  { from: 2, to: 1, title: 'Open', detail: 'They click Open. Only the ID is sent. The #KEY part never leaves the browser.' },
  { from: 1, to: 2, title: 'Deliver', detail: 'The server returns the ciphertext and counts one view.' },
  { from: 2, to: 2, title: 'Decrypt', detail: 'Their browser unlocks it with the KEY from the link.' },
  { from: 1, to: 1, title: 'Delete', detail: 'At the view limit or expiry, the ciphertext is erased.' },
];

const RECEIVE: Step[] = [
  { from: 0, to: 0, title: 'Make keys', detail: 'Your browser makes a key pair and locks the private key with your password or passkey.' },
  { from: 0, to: 1, title: 'Create inbox', detail: 'The public key and the locked private key are sent. Nothing readable.' },
  { from: 0, to: 2, title: 'Share send link', detail: 'The link is /send/ID#FINGERPRINT. It is safe to post anywhere.', outside: true },
  { from: 2, to: 1, title: 'Get public key', detail: 'Their browser fetches your public key and checks it against the fingerprint.' },
  { from: 2, to: 2, title: 'Encrypt to you', detail: 'The message is encrypted so that only your private key can open it.' },
  { from: 2, to: 1, title: 'Send', detail: 'Only ciphertext is uploaded. The sender stays anonymous.' },
  { from: 0, to: 1, title: 'Fetch', detail: 'You open your private link. The server returns the locked key and messages.' },
  { from: 0, to: 0, title: 'Unlock and read', detail: 'Your password or passkey unlocks the private key on your device.' },
];

export default function HowItWorksPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 pb-8 pt-14 sm:px-8 lg:pt-20">
      <h1 className="rise text-balance text-4xl font-semibold leading-tight tracking-tight">
        How it works
      </h1>
      <p
        className="rise mt-5 max-w-xl text-lg leading-relaxed text-muted"
        style={{ '--i': 1 } as React.CSSProperties}
      >
        Follow a secret from one browser to another. The server only ever
        holds ciphertext.
      </p>

      <h2 className="mt-16 text-xl font-semibold tracking-tight">Send a secret</h2>
      <div className="mt-8">
        <FlowDiagram
          actors={['Your browser', 'NoneKnow server', 'Their browser']}
          steps={SEND}
          knows="The ciphertext, a random ID, the view limit and the expiry."
          never="Your message, or the key. The key never leaves the link."
        />
      </div>

      <h2 className="mt-20 text-xl font-semibold tracking-tight">Receive a secret</h2>
      <div className="mt-8">
        <FlowDiagram
          actors={['You (owner)', 'NoneKnow server', 'Sender']}
          steps={RECEIVE}
          knows="Your public key, your locked private key, and ciphertext."
          never="Your password, your passkey, or your unlocked private key."
        />
      </div>

      <p className="mt-16 max-w-xl text-muted">
        Don’t take our word for it. Each form has a “See what the server
        receives” panel that shows the real request, and your browser’s Network
        tab will match it.{' '}
        <Link href="/security" className="font-medium text-brand hover:underline">
          What we store
        </Link>
      </p>

      <div className="mt-12">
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
