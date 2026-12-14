import Link from 'next/link';
import { headers } from 'next/headers';
import { FiArrowRight } from 'react-icons/fi';
import CreateForm from '@/components/CreateForm';
import Faq from '@/components/Faq';
import JsonLd from '@/components/JsonLd';
import { FAQ, SITE_URL } from '@/lib/site';

export default async function HomePage() {
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <>
      <section className="mx-auto grid max-w-5xl gap-14 px-5 pb-8 pt-14 sm:px-8 lg:grid-cols-[1fr_26rem] lg:items-center lg:gap-20 lg:pt-24">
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
            Encrypted in your browser. Read once, then gone.
          </p>
          <p
            className="rise mt-10"
            style={{ '--i': 2 } as React.CSSProperties}
          >
            <Link
              href="/inbox"
              className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand"
            >
              Need to receive a secret instead?
              <FiArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </p>
        </div>

        <div
          id="create"
          className="rise rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8"
          style={{ '--i': 2 } as React.CSSProperties}
        >
          <CreateForm />
        </div>
      </section>

      <section className="mx-auto mt-32 max-w-3xl px-5 sm:px-8">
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
