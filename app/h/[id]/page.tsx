'use client';

import { use, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FiAlertTriangle } from 'react-icons/fi';
import { Panel, Status, primaryBtn } from '@/components/Panel';
import Spinner from '@/components/Spinner';
import { trpc } from '@/utils/trpc';
import { decryptFromSharing } from '@/lib/crypto-client';

/** Receives a scanned rotating-QR handoff and forwards to the real link. */
export default function HandoffPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [failed, setFailed] = useState(false);
  const started = useRef(false);
  const { mutateAsync } = trpc.handoff.claim.useMutation();

  useEffect(() => {
    // Guard against StrictMode double-run: a handoff can only be claimed once.
    if (started.current) return;
    started.current = true;

    (async () => {
      try {
        const key = window.location.hash.replace(/^#/, '');
        if (!key) throw new Error('no key');
        const { cipher } = await mutateAsync({ id });
        const target = new URL(await decryptFromSharing(cipher, key));
        // Only ever forward to a message page on this very site.
        if (
          target.origin !== window.location.origin ||
          !target.pathname.startsWith('/read/')
        ) {
          throw new Error('bad target');
        }
        window.location.replace(target.pathname + target.hash);
      } catch {
        setFailed(true);
      }
    })();
  }, [id, mutateAsync]);

  return (
    <Panel>
      {failed ? (
        <>
          <Status icon={FiAlertTriangle} tone="danger" title="QR code expired">
            Each code works once, for a few seconds. Ask the sender to show a
            new one.
          </Status>
          <div className="mt-8 flex justify-center">
            <Link href="/" className={primaryBtn}>
              Create your own link
            </Link>
          </div>
        </>
      ) : (
        <p className="flex items-center justify-center gap-3 text-muted">
          <Spinner /> Opening securely
        </p>
      )}
    </Panel>
  );
}
