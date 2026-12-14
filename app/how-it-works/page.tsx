import type { Metadata } from 'next';
import Link from 'next/link';
import { FiEye } from 'react-icons/fi';
import FlowDiagram, { type Step } from '@/components/FlowDiagram';

export const metadata: Metadata = {
  title: 'How NoneKnow works: zero-knowledge, self-destructing messages',
  description:
    'Learn how NoneKnow encrypts your message in the browser with AES-256-GCM, keeps the key in the URL fragment, and deletes the data after reading.',
  alternates: { canonical: '/how-it-works' },
};

const SEND: Step[] = [
  { from: 0, to: 0, title: 'Encrypt', detail: 'A random key locks your message.' },
  { from: 0, to: 1, title: 'Upload', detail: 'Only ciphertext and limits are sent.' },
  { from: 0, to: 2, title: 'Share the link', detail: 'The key rides after the #.', outside: true },
  { from: 2, to: 1, title: 'Open', detail: 'Only the ID is sent, never the #key.' },
  { from: 1, to: 2, title: 'Deliver', detail: 'Ciphertext returns. One view counted.' },
  { from: 2, to: 2, title: 'Decrypt', detail: 'Their browser unlocks it.' },
  { from: 1, to: 1, title: 'Delete', detail: 'Gone at the limit or expiry.' },
];

const RECEIVE: Step[] = [
  { from: 0, to: 0, title: 'Make keys', detail: 'Private key locked by your password or passkey.' },
  { from: 0, to: 1, title: 'Create inbox', detail: 'Public key and locked private key are sent.' },
  { from: 0, to: 2, title: 'Share send link', detail: 'Safe to post anywhere.', outside: true },
  { from: 2, to: 1, title: 'Get public key', detail: 'Checked against the link’s fingerprint.' },
  { from: 2, to: 2, title: 'Encrypt to you', detail: 'Only your private key can open it.' },
  { from: 2, to: 1, title: 'Send', detail: 'Only ciphertext is uploaded.' },
  { from: 0, to: 1, title: 'Fetch', detail: 'You get the locked key and messages.' },
  { from: 0, to: 0, title: 'Unlock and read', detail: 'On your device only.' },
];

export default function HowItWorksPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 pb-8 pt-14 sm:px-8 lg:pt-20">
      <h1 className="rise text-balance text-4xl font-semibold leading-tight tracking-tight">
        How it works
      </h1>

      <h2 className="mt-16 text-xl font-semibold tracking-tight">Send a secret</h2>
      <div className="mt-8">
        <FlowDiagram
          actors={['Your browser', 'NoneKnow server', 'Their browser']}
          steps={SEND}
          knows="Ciphertext, an ID, the limits."
          never="Your message or the key."
        />
      </div>

      <h2 className="mt-20 text-xl font-semibold tracking-tight">Receive a secret</h2>
      <div className="mt-8">
        <FlowDiagram
          actors={['You (owner)', 'NoneKnow server', 'Sender']}
          steps={RECEIVE}
          knows="Your public key, a locked private key, ciphertext."
          never="Your password, passkey or unlocked key."
        />
      </div>

      <p className="mt-16 flex items-center gap-3 text-muted">
        <FiEye className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>
          Verify it: watch your browser’s Network tab. Only ciphertext leaves.
        </span>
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
