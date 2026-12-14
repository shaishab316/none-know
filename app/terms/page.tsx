import type { Metadata } from 'next';
import type { IconType } from 'react-icons';
import {
  FiAlertTriangle,
  FiClock,
  FiGift,
  FiGithub,
  FiKey,
  FiShield,
  FiSlash,
  FiTrash2,
} from 'react-icons/fi';
import { REPO_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Terms of use',
  description:
    'Plain-language terms for using NoneKnow, the free, open-source, self-destructing secret sharing tool.',
  alternates: { canonical: '/terms' },
};

const TERMS: [IconType, string, string][] = [
  [FiGift, 'Free, as is', 'NoneKnow is free and open source (MIT). It comes without warranties, and it may change or go offline.'],
  [FiSlash, 'Use it lawfully', 'Don’t use it to share illegal content, to harass anyone, or to attack the service. We can block abuse.'],
  [FiKey, 'You hold the keys', 'Anyone with a full link can read that message. Lost links, passwords, passkeys and recovery phrases cannot be recovered by anyone, including us.'],
  [FiClock, 'Messages expire', 'Messages and inboxes are deleted at their limit, or after 5 years at most. We don’t keep backups of your content, and we can’t read it.'],
  [FiTrash2, 'We can remove data', 'We may delete data or limit access at any time to keep the service safe and running.'],
  [FiShield, 'Your responsibility', 'You are responsible for what you send and who you send it to. Check the recipient before sharing a secret.'],
  [FiAlertTriangle, 'Liability', 'To the extent the law allows, we aren’t liable for losses from using the service, including lost or leaked links.'],
];

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 pb-8 pt-14 sm:px-8 lg:pt-20">
      <h1 className="rise text-balance text-4xl font-semibold leading-tight tracking-tight">
        Terms of use
      </h1>
      <p className="mt-4 text-muted">
        By creating a link, inbox or message, you accept these terms.
      </p>

      <ul className="mt-10 divide-y divide-line border-y border-line">
        {TERMS.map(([Icon, title, text]) => (
          <li key={title} className="flex gap-4 py-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-medium">{title}</h2>
              <p className="mt-1 leading-relaxed text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-8 flex items-center gap-3 text-sm text-muted">
        <FiGithub className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>
          What we store and what we never see:{' '}
          <a href="/security" className="font-medium text-brand hover:underline">
            Security and privacy
          </a>
          . Source:{' '}
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className="font-medium text-brand hover:underline">
            GitHub
          </a>
          .
        </span>
      </p>
    </main>
  );
}
