import Link from 'next/link';
import { REPO_URL } from '@/lib/site';

const LINK = 'transition-colors hover:text-fg';

export default function SiteFooter() {
  return (
    <footer
      style={{ viewTransitionName: 'site-footer' }}
      className="mt-24 border-t border-line"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-5 py-10 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>Free and open source. No accounts, no cookies.</p>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3">
          <Link href="/how-it-works" className={LINK}>
            How it works
          </Link>
          <Link href="/use-cases" className={LINK}>
            Use cases
          </Link>
          <Link href="/security" className={LINK}>
            Security
          </Link>
          <Link href="/terms" className={LINK}>
            Terms
          </Link>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={LINK}>
            Source
          </a>
          <a href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer" className={LINK}>
            Report a problem
          </a>
        </nav>
      </div>
    </footer>
  );
}
