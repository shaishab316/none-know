import { FiEyeOff, FiGithub, FiLock } from 'react-icons/fi';
import { REPO_URL } from '@/lib/site';

/** The three things a visitor most needs to believe, as icons, not prose. */
export default function TrustRow() {
  const item = 'flex items-center gap-2';
  return (
    <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted">
      <li className={item}>
        <FiLock className="h-4 w-4 text-brand" aria-hidden="true" /> Encrypted
      </li>
      <li className={item}>
        <FiEyeOff className="h-4 w-4 text-brand" aria-hidden="true" /> Can’t read it
      </li>
      <li>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`${item} hover:text-fg`}
        >
          <FiGithub className="h-4 w-4 text-brand" aria-hidden="true" /> Open source
        </a>
      </li>
    </ul>
  );
}
