import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import type { IconType } from 'react-icons';
import {
  FiArrowRight,
  FiChevronDown,
  FiCode,
  FiFileText,
  FiInbox,
  FiKey,
  FiLock,
  FiShield,
  FiUsers,
  FiWifi,
} from 'react-icons/fi';
import JsonLd from '@/components/JsonLd';
import { USE_CASES } from '@/lib/usecases';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Use cases: share passwords, API keys & private notes securely',
  description:
    'How to share a password securely, send API keys, .env files, login details and private notes with a free, encrypted, self-destructing one-time link.',
  alternates: { canonical: '/use-cases' },
};

const ICONS: Record<string, IconType> = {
  'share-password-securely': FiKey,
  'send-api-keys-securely': FiCode,
  'share-env-files-securely': FiFileText,
  'send-credentials-to-clients': FiUsers,
  'share-wifi-and-door-codes': FiWifi,
  'share-recovery-codes': FiShield,
  'receive-passwords-from-clients': FiInbox,
  'private-notes-and-sensitive-info': FiLock,
};

export default async function UseCasesPage() {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <main className="mx-auto max-w-2xl px-5 pb-8 pt-14 sm:px-8 lg:pt-20">
      <h1 className="rise text-balance text-4xl font-semibold leading-tight tracking-tight">
        What people send
      </h1>

      <div className="mt-12 divide-y divide-line border-y border-line">
        {USE_CASES.map((u) => {
          const Icon = ICONS[u.slug] ?? FiLock;
          const receive = u.slug.startsWith('receive');
          return (
            <details key={u.slug} id={u.slug} className="group scroll-mt-24">
              <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 py-3 [&::-webkit-details-marker]:hidden">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="flex-1 font-medium">{u.title}</span>
                <FiChevronDown
                  className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="pb-6 pl-14 pr-2">
                <p className="leading-relaxed text-muted">{u.why}</p>
                <Link
                  href={receive ? '/inbox' : '/'}
                  className="group/cta mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand"
                >
                  {receive ? 'Create an inbox' : 'Send a secret'}
                  <FiArrowRight
                    className="h-4 w-4 transition-transform group-hover/cta:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </details>
          );
        })}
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
