import Link from 'next/link';
import { headers } from 'next/headers';
import { FiCode, FiEyeOff, FiGift, FiLock, FiUserX } from 'react-icons/fi';
import CreateForm from '@/components/CreateForm';
import Faq from '@/components/Faq';
import JsonLd from '@/components/JsonLd';
import { FAQ, SITE_URL } from '@/lib/site';
import { REPO_URL } from '@/components/SiteHeader';
import { USE_CASES } from '@/lib/usecases';

const TRUST = [
  { icon: FiGift, title: 'Free forever', text: 'No paid tier, no ads.' },
  { icon: FiCode, title: 'Open source', text: 'Audit every line on GitHub.' },
  { icon: FiEyeOff, title: 'Zero-knowledge', text: 'We can’t read your message.' },
  { icon: FiUserX, title: 'No account', text: 'No sign-up, no cookies.' },
];

const STEPS = [
  { n: 1, title: 'Write your secret', text: 'It is encrypted on your device with AES-256 before anything is sent.' },
  { n: 2, title: 'Share the one-time link', text: 'The key sits after the # in the link, which browsers never send to us.' },
  { n: 3, title: 'It destroys itself', text: 'After the view limit or expiry, the encrypted data is deleted for good.' },
];

export default async function HomePage() {
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-start lg:gap-16 lg:py-16">
        <div className="lg:sticky lg:top-10">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-muted">
            <FiLock className="text-brand" aria-hidden="true" />
            End-to-end encrypted · Open source
          </p>
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
            Share passwords securely with{' '}
            <span className="text-brand">self-destructing</span> messages
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Create a one-time link. Your message is encrypted in your browser,
            read once, then deleted. Not even we can read it.
          </p>

          <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-4">
            {TRUST.map(({ icon: Icon, title, text }) => (
              <li
                key={title}
                className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4"
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold">{title}</p>
                  <p className="text-xs text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-6 text-sm text-muted">
            Need to <em>receive</em> a password instead?{' '}
            <Link href="/inbox" className="font-medium text-brand underline">
              Create a secure inbox
            </Link>{' '}
            locked by your password or passkey.
          </p>

          <p className="mt-3 text-sm text-muted">
            Don’t trust us? Good, you shouldn’t have to.{' '}
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-brand underline"
            >
              Read the code
            </a>{' '}
            or{' '}
            <Link href="/security" className="font-medium text-brand underline">
              see exactly what we store
            </Link>
            .
          </p>
        </div>

        <div
          id="create"
          className="rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-7"
        >
          <CreateForm />
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight">
            How NoneKnow keeps secrets secret
          </h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-xl bg-surface-2 p-6">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-brand-fg">
                  {s.n}
                </span>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
          <Link
            href="/how-it-works"
            className="mt-6 inline-block text-sm font-medium text-brand underline"
          >
            See the full technical explanation →
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight">
          What you can send securely
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.slice(0, 6).map((u) => (
            <li key={u.slug}>
              <Link
                href={`/use-cases#${u.slug}`}
                className="block h-full rounded-xl border border-line bg-surface p-5 transition-colors hover:border-brand"
              >
                <h3 className="font-semibold">{u.title}</h3>
                <p className="mt-1 text-sm text-muted">{u.short}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-3xl px-4 pb-14 sm:px-6">
        <h2 className="mb-6 text-2xl font-bold tracking-tight">
          Frequently asked questions
        </h2>
        <Faq />
      </section>

      <JsonLd
        nonce={nonce}
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          '@id': `${SITE_URL}/#faq`,
          mainEntity: FAQ.map(({ q, a }) => ({
            '@type': 'Question',
            name: q,
            acceptedAnswer: { '@type': 'Answer', text: a },
          })),
        }}
      />
    </>
  );
}
