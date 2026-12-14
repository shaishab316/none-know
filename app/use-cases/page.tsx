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
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        What people use NoneKnow for
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Anything you wouldn’t want sitting in a chat history: send it as a
        one-time, encrypted, self-destructing link.
      </p>

      <div className="mt-10 space-y-5">
        {USE_CASES.map((u) => (
          <section
            key={u.slug}
            id={u.slug}
            className="scroll-mt-20 rounded-2xl border border-line bg-surface p-6"
          >
            <h2 className="text-xl font-semibold">{u.title}</h2>
            <p className="mt-2 leading-relaxed text-muted">{u.why}</p>
            <p className="mt-3 rounded-lg bg-brand-soft p-3 text-sm text-brand">
              <strong>Tip:</strong> {u.tip}
            </p>
          </section>
        ))}
      </div>

      <div className="mt-12 text-center">
        <Link
          href="/"
          className="inline-flex min-h-14 items-center rounded-xl bg-brand px-8 text-base font-semibold text-brand-fg hover:bg-brand-hover"
        >
          Create a secret link, free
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
