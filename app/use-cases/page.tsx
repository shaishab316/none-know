import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import JsonLd from '@/components/JsonLd';
import { USE_CASES } from '@/lib/usecases';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Use cases: share passwords, API keys & private notes securely',
  description:
    'How to share a password securely, send API keys, .env files, login details and private notes with a free, encrypted, self-destructing one-time link.',
  alternates: { canonical: '/use-cases' },
};

export default async function UseCasesPage() {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <main className="mx-auto max-w-2xl px-5 pb-8 pt-14 sm:px-8 lg:pt-20">
      <h1 className="rise text-balance text-4xl font-semibold leading-tight tracking-tight">
        What people send
      </h1>
      <p
        className="rise mt-5 text-lg leading-relaxed text-muted"
        style={{ '--i': 1 } as React.CSSProperties}
      >
        Anything you wouldn’t want sitting in a chat history.
      </p>

      <div className="mt-14 divide-y divide-line border-y border-line">
        {USE_CASES.map((u) => (
          <section key={u.slug} id={u.slug} className="scroll-mt-24 py-8">
            <h2 className="text-lg font-semibold tracking-tight">{u.title}</h2>
            <p className="mt-2 leading-relaxed text-muted">{u.why}</p>
            <p className="mt-4 text-sm">
              <span className="font-medium text-brand">Tip</span>{' '}
              <span className="text-muted">{u.tip}</span>
            </p>
          </section>
        ))}
      </div>

      <div className="mt-14">
        <Link
          href="/"
          className="inline-flex min-h-14 items-center rounded-xl bg-brand px-8 text-base font-semibold text-brand-fg hover:bg-brand-hover"
        >
          Create a secret link
        </Link>
      </div>

      <JsonLd
        nonce={nonce}
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'NoneKnow use cases',
          itemListElement: USE_CASES.map((u, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: u.title,
            url: `${SITE_URL}/use-cases#${u.slug}`,
          })),
        }}
      />
    </main>
  );
}
