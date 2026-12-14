import Link from 'next/link';
import { FiGithub } from 'react-icons/fi';
import Logo from './Logo';

export const REPO_URL = 'https://github.com/shaishab316/none-know';

const LINK =
  'rounded-lg px-3 py-2.5 text-muted transition-colors hover:bg-surface-2 hover:text-fg';

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
          <Logo />
          <span className="text-lg">NoneKnow</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm">
          <Link href="/inbox" className={LINK}>
            Inbox
          </Link>
          <Link href="/security" className={`${LINK} hidden sm:block`}>
            Security
          </Link>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Source code on GitHub"
            className={`${LINK} flex items-center gap-2`}
          >
            <FiGithub className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
