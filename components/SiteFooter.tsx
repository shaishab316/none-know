import Link from 'next/link';
import { REPO_URL } from './SiteHeader';

export default function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>
          NoneKnow is free and open source (MIT). No accounts. No cookies. No
          ads.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link href="/how-it-works" className="hover:text-fg">
            How it works
          </Link>
          <Link href="/inbox" className="hover:text-fg">
            Secure inbox
          </Link>
          <Link href="/use-cases" className="hover:text-fg">
            Use cases
          </Link>
          <Link href="/security" className="hover:text-fg">
            Security &amp; privacy
          </Link>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-fg"
          >
            Source code
          </a>
          <a
            href={`${REPO_URL}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-fg"
          >
            Report a problem
          </a>
        </nav>
      </div>
    </footer>
  );
}
