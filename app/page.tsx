import Link from 'next/link';
import { headers } from 'next/headers';
import { FiArrowRight, FiCode, FiLock, FiTrash2 } from 'react-icons/fi';
import CreateForm from '@/components/CreateForm';
import Faq from '@/components/Faq';
import JsonLd from '@/components/JsonLd';
import { FAQ, SITE_URL } from '@/lib/site';
import { REPO_URL } from '@/components/SiteHeader';
import { USE_CASES } from '@/lib/usecases';

const POINTS = [
  { icon: FiLock, text: 'Encrypted in your browser before it leaves' },
  { icon: FiTrash2, text: 'Deleted after it is read or expires' },
  { icon: FiCode, text: 'Free, open source, no account' },
];

export default async function HomePage() {
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <>
      <section className="mx-auto grid max-w-5xl gap-14 px-5 pb-8 pt-14 sm:px-8 lg:grid-cols-[1fr_26rem] lg:gap-20 lg:pt-24">
        <div>
          <h1
            className="rise text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl"
            style={{ '--i': 0 } as React.CSSProperties}
          >
            Send a secret that deletes itself.
          </h1>
          <p
            className="rise mt-6 max-w-md text-lg leading-relaxed text-muted"
            style={{ '--i': 1 } as React.CSSProperties}
          >
            Passwords, API keys, private notes. One link, read once.
          </p>

          <ul className="mt-10 space-y-5">
            {POINTS.map(({ icon: Icon, text }, i) => (
              <li
                key={text}
                className="rise flex items-center gap-4"
                style={{ '--i': i + 2 } as React.CSSProperties}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>

          <p
            className="rise mt-12 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm"
            style={{ '--i': 5 } as React.CSSProperties}
          >
            <Link
              href="/inbox"
              className="group inline-flex items-center gap-2 font-medium text-brand"
            >
              Need to receive one instead?
              <FiArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted underline-offset-4 hover:text-fg hover:underline"
            >
              Read the code
            </a>
          </p>
        </div>

        <div
          id="create"
          className="rise self-start rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
          style={{ '--i': 2 } as React.CSSProperties}
        >
          <CreateForm />
        </div>
      </section>

      <section className="mx-auto mt-28 max-w-5xl px-5 sm:px-8">
        <h2 className="text-2xl font-semibold tracking-tight">Good for</h2>
        <ul className="mt-6 flex flex-wrap gap-3">
          {USE_CASES.slice(0, 6).map((u) => (
            <li key={u.slug}>
              <Link
                href={`/use-cases#${u.slug}`}
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-5 text-sm transition-colors hover:border-brand hover:text-brand"
              >
                {u.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto mt-28 max-w-3xl px-5 sm:px-8">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">Questions</h2>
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
