import Link from 'next/link';
import { CheckRow } from './CheckRow';

/**
 * "I agree to the Terms." Checked by default, as on most sites, and it can be
 * unchecked. Submit is blocked until it is checked. Put it in a CheckGroup.
 */
export default function TermsCheck({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <CheckRow checked={checked} onChange={onChange}>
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
    </CheckRow>
  );
}
