import type { Metadata } from 'next';
import { REPO_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Security & privacy: what NoneKnow stores and what it can’t protect',
  description:
    'Exactly what NoneKnow stores, what it never sees, how analytics is kept private, and the honest limits of a zero-knowledge, self-destructing message service.',
  alternates: { canonical: '/security' },
};

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-muted">{children}</div>
    </section>
  );
}

const LIST = 'list-disc space-y-2 pl-5 marker:text-line';

export default function SecurityPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 pb-8 pt-14 sm:px-8 lg:pt-20">
      <h1 className="rise text-balance text-4xl font-semibold leading-tight tracking-tight">
        Security and privacy
      </h1>
      <p
        className="rise mt-5 text-lg leading-relaxed text-muted"
        style={{ '--i': 1 } as React.CSSProperties}
      >
        What we store, what we never see, and where the limits are.
      </p>

      <Block title="What we store">
        <ul className={LIST}>
          <li>The encrypted message, which we cannot decrypt.</li>
          <li>A random 128-bit ID, the view limit and the expiry.</li>
          <li>Short-lived request counters for abuse limits, keyed by a hash of your IP that only this server can compute. The IP itself is never saved, and counters delete themselves within an hour.</li>
        </ul>
        <p>Everything is deleted at the view limit or expiry. Nothing lasts beyond 30 days.</p>
      </Block>

      <Block title="What we never see">
        <ul className={LIST}>
          <li>Your plaintext.</li>
          <li>The decryption key. It stays in the URL fragment.</li>
          <li>Who you are. No accounts, no cookies.</li>
          <li>The only thing saved in your browser is a flag that you saw the welcome tour. It stays on your device.</li>
        </ul>
      </Block>

      <Block title="How it is protected">
        <ul className={LIST}>
          <li>AES-256-GCM with a fresh random key per message (Web Crypto).</li>
          <li>Unguessable 128-bit IDs, so nobody can find or burn a message without its link.</li>
          <li>Atomic view counting. A one-view message can never be read twice, even by simultaneous requests.</li>
          <li>Revealing needs a deliberate click and a POST, so link previews and scanners can’t destroy it.</li>
          <li>Rotating single-use QR codes that expire in under a minute.</li>
          <li>Server-side expiry, independent of anyone’s clock.</li>
          <li>Strict Content Security Policy, no framing, no-referrer, HSTS and no caching of message pages.</li>
        </ul>
      </Block>

      <Block title="Abuse limits">
        <ul className={LIST}>
          <li>A human check (Cloudflare Turnstile) before anything is created or sent.</li>
          <li>Per-client rate limits on every endpoint, with a clear message telling you how long to wait.</li>
          <li>Messages up to 100 KB. The size is checked in your browser, so nothing is silently cut off, and again on the server.</li>
          <li>Inboxes accept a fixed number of messages, and one sender can’t fill one alone.</li>
          <li>Oversized or malformed requests are rejected before they are parsed.</li>
        </ul>
      </Block>

      <section id="inbox" className="mt-14 scroll-mt-24">
        <h2 className="text-xl font-semibold tracking-tight">Secure inbox</h2>
        <div className="mt-4 space-y-4 leading-relaxed text-muted">
          <p>
            Public-key encryption. Your browser makes an ECDH P-256 key pair.
            Senders encrypt to your public key (ECDH, HKDF, AES-256-GCM, bound
            to the inbox ID). Only your private key can decrypt.
          </p>
          <ul className={LIST}>
            <li>Your private key is stored only in wrapped (encrypted) form.</li>
            <li><strong className="font-medium text-fg">Two factors</strong> unwrap it: the secret in your private link, plus your password (PBKDF2-SHA-256, 600,000 rounds) or passkey (WebAuthn PRF). A leaked database can’t be brute-forced.</li>
            <li>The send link carries your key’s fingerprint. The sender’s browser refuses to send if the server returns a different key.</li>
            <li>Auto-locks after 5 minutes, holds a limited number of messages, expires within 30 days.</li>
          </ul>
          <p>
            <strong className="font-medium text-fg">Limits.</strong> Lose the
            private link or the password or passkey and the messages are gone
            for everyone. Senders are anonymous. Share the send link exactly as
            created so the fingerprint check works.
          </p>
        </div>
      </section>

      <Block title="Analytics">
        <p>
          Vercel Web Analytics counts page visits without cookies or IP
          storage. It never loads on message, inbox or QR pages, and URLs are
          stripped of queries and fragments first. Turnstile runs only when you
          create or send. Our host may keep standard infrastructure logs.
        </p>
      </Block>

      <Block title="Limits of this model">
        <ul className={LIST}>
          <li>Anyone with the full link can read the message. Send it over a channel only the recipient sees.</li>
          <li>You trust the code served to your browser. That is why this is open source and can be self-hosted.</li>
          <li>Malware or a malicious extension on a device can see what is typed or read.</li>
          <li>A recipient can copy a message once it is open.</li>
        </ul>
      </Block>

      <Block title="Open source">
        <p>
          MIT licensed at{' '}
          <a href={REPO_URL} className="font-medium text-brand hover:underline" target="_blank" rel="noopener noreferrer">
            github.com/shaishab316/none-know
          </a>
          . Found a vulnerability? Open a GitHub issue without exploit details.
        </p>
      </Block>
    </main>
  );
}
