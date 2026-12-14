import type { Metadata } from 'next';
import { REPO_URL } from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Security & privacy: what NoneKnow stores and what it can’t protect',
  description:
    'Exactly what NoneKnow stores, what it never sees, how analytics is kept private, and the honest limits of a zero-knowledge, self-destructing message service.',
  alternates: { canonical: '/security' },
};

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 leading-relaxed text-muted">{children}</div>
    </section>
  );
}

export default function SecurityPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Security &amp; privacy
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        A security tool should explain itself plainly, including its
        limitations. Here is the complete picture.
      </p>

      <Block title="What we store">
        <ul className="list-disc space-y-1 pl-5">
          <li>The encrypted message (ciphertext we cannot decrypt).</li>
          <li>A random 128-bit message ID.</li>
          <li>The view limit, view count and expiry time.</li>
        </ul>
        <p>
          Everything is deleted when the view limit or expiry is reached. Nothing
          is stored longer than 30 days.
        </p>
      </Block>

      <Block title="What we never see">
        <ul className="list-disc space-y-1 pl-5">
          <li>Your plaintext message.</li>
          <li>The decryption key (it stays in the URL fragment).</li>
          <li>Your identity: there are no accounts or cookies.</li>
        </ul>
      </Block>

      <Block title="How it is protected">
        <ul className="list-disc space-y-1 pl-5">
          <li>AES-256-GCM encryption with a fresh random key per message (Web Crypto API).</li>
          <li>Unguessable 128-bit IDs, so nobody can find or burn a message without its link.</li>
          <li>Atomic view counting, so a “1 view” message can never be read twice, even by simultaneous requests.</li>
          <li>Revealing requires an explicit click and a POST request, so link previews and scanners can’t destroy your message.</li>
          <li>Strict Content Security Policy, no inline scripts, no framing, no-referrer, HSTS, and no caching of message pages.</li>
          <li>Rotating QR codes: the QR holds a single-use handoff, encrypted in your browser, that expires in under a minute and is replaced every 30 seconds. A photo or screenshot of an old QR is useless.</li>
          <li>Server-side expiry, so limits don’t depend on anyone’s device clock.</li>
        </ul>
      </Block>

      <section id="inbox" className="mt-10 scroll-mt-20">
        <h2 className="text-xl font-bold tracking-tight">Secure inbox (receiving secrets)</h2>
        <div className="mt-3 space-y-3 leading-relaxed text-muted">
          <p>
            The inbox uses public-key encryption. Your browser creates an
            ECDH P-256 key pair; the sender’s browser encrypts to your public
            key (ECDH, HKDF, AES-256-GCM, bound to the inbox ID). Only your
            private key can decrypt.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Your private key is stored on our server only in <strong>wrapped</strong> (encrypted) form.</li>
            <li>The wrapping key needs <strong>two factors</strong>: the secret in your private manage link, and your password (PBKDF2-SHA-256, 600,000 iterations) or passkey (WebAuthn PRF). A leaked database alone cannot be brute-forced.</li>
            <li>The send link carries your key’s fingerprint. The sender’s browser checks it and refuses to send if the server returns a different key.</li>
            <li>Inboxes auto-lock after 5 minutes, accept a limited number of messages, and expire within 30 days.</li>
          </ul>
          <p>
            <strong>Limits:</strong> if you lose the private link or the
            password/passkey, messages cannot be recovered by anyone. Senders
            are anonymous: a message proves nothing about who wrote it. A
            sender who gets a send link without the fingerprint cannot verify
            the key, so share the link exactly as created.
          </p>
        </div>
      </section>

      <Block title="Analytics, without compromising privacy">
        <p>
          We use Vercel Web Analytics to count page visits. It is cookieless and
          does not store IP addresses. It is <strong>never loaded on message
          pages</strong>, and URLs are stripped of any query string or fragment
          before being reported. Cloudflare Turnstile runs only when creating a
          message, to stop bots. Our hosting provider may keep standard
          infrastructure request logs.
        </p>
      </Block>

      <Block title="Honest limitations">
        <ul className="list-disc space-y-1 pl-5">
          <li>Anyone who has the full link can read the message. Send it through a channel only the recipient can see.</li>
          <li>You trust the website code served to your browser. That is why NoneKnow is open source, and you can host your own copy.</li>
          <li>A compromised device (malware, malicious browser extension) can see what you type or read.</li>
          <li>Once a recipient reads a message they can copy it. We can’t prevent that.</li>
        </ul>
      </Block>

      <Block title="Open source">
        <p>
          The complete source is published under the MIT license at{' '}
          <a href={REPO_URL} className="font-medium text-brand underline" target="_blank" rel="noopener noreferrer">
            github.com/shaishab316/none-know
          </a>
          . Found a vulnerability? Please open a GitHub issue (without exploit
          details) or contact the maintainer through the repository.
        </p>
      </Block>
    </main>
  );
}
