'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FiGithub } from 'react-icons/fi';
import Logo from './Logo';
import { REPO_URL } from '@/lib/site';

const LINK =
  'rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-surface-2 hover:text-fg';

const NAV = [
  { href: '/', label: 'Send', main: true },
  { href: '/inbox', label: 'Receive', main: true },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/security', label: 'Security' },
] as const;

export default function SiteHeader() {
  const path = usePathname();
  // Send / Receive already sit on those two pages as a switch.
  const onModePage = path === '/' || path === '/inbox';

  return (
    <header
      style={{ viewTransitionName: 'site-header' }}
      className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur"
    >
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <Logo />
          <span className="text-lg">NoneKnow</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          {NAV.filter((n) => !(onModePage && 'main' in n)).map((n) => {
            const active = path === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? 'page' : undefined}
                className={`${LINK} ${active ? 'font-medium text-fg' : 'text-muted'} ${
                  'main' in n ? '' : 'hidden sm:block'
                }`}
              >
                {n.label}
              </Link>
            );
          })}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Source code on GitHub"
            className={`${LINK} flex items-center gap-2 text-muted`}
          >
            <FiGithub className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
