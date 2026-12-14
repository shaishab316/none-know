import Link from 'next/link';
import { FiCompass } from 'react-icons/fi';
import { Panel, Status, primaryBtn } from '@/components/Panel';

export default function NotFound() {
  return (
    <Panel>
      <Status icon={FiCompass} title="Page not found">
        That page doesn’t exist.
      </Status>
      <div className="mt-8 flex justify-center">
        <Link href="/" className={primaryBtn}>
          Create a secret link
        </Link>
      </div>
    </Panel>
  );
}
