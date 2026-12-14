import Link from 'next/link';
import { FiCheck } from 'react-icons/fi';

/**
 * "By creating, you accept the Terms." Checked by default, as on most sites,
 * and it can be unchecked. Submit is blocked until it is checked.
 */
export default function TermsCheck({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-muted">
      <span className="relative flex h-5 w-5 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer h-5 w-5 cursor-pointer appearance-none rounded border border-line bg-bg transition-colors checked:border-brand checked:bg-brand"
        />
        <FiCheck
          className="pointer-events-none absolute inset-0 m-auto h-3.5 w-3.5 text-brand-fg opacity-0 peer-checked:opacity-100"
          aria-hidden="true"
        />
      </span>
      <span>
        I agree to the{' '}
        <Link
          href="/terms"
          target="_blank"
          rel="noopener"
          className="font-medium text-fg underline-offset-4 hover:underline"
        >
          Terms
        </Link>
      </span>
    </label>
  );
}
