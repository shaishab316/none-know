import Link from 'next/link';
import { FiGithub } from 'react-icons/fi';
import Logo from './Logo';

export const REPO_URL = 'https://github.com/shaishab316/none-know';

export default function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-semibold">
          <Logo />
          <span className="text-lg tracking-tight">NoneKnow</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1 text-sm sm:gap-2">
          <Link
            href="/inbox"
            className="rounded-md px-3 py-2 text-muted hover:text-fg"
          >
            Secure inbox
          </Link>
          <Link
            href="/how-it-works"
            className="hidden rounded-md px-3 py-2 text-muted hover:text-fg sm:block"
          >
            How it works
          </Link>
          <Link
            href="/security"
            className="hidden rounded-md px-3 py-2 text-muted hover:text-fg sm:block"
          >
            Security
          </Link>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-md border border-line px-3 py-2 font-medium hover:bg-surface-2"
          >
            <FiGithub aria-hidden="true" />
            <span>Open source</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
