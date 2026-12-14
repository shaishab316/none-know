'use client';

import { use, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { FiAlertTriangle } from 'react-icons/fi';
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
    <main className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
        {failed ? (
          <>
            <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-soft text-danger">
              <FiAlertTriangle className="h-6 w-6" aria-hidden="true" />
            </span>
            <h1 className="text-xl font-semibold">This QR code has expired</h1>
            <p className="mt-2 text-muted">
              For safety, each code works once and only for a few seconds. Ask
              the sender to show the QR code again.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-brand px-5 font-semibold text-brand-fg hover:bg-brand-hover"
            >
              Create your own secret link
            </Link>
          </>
        ) : (
          <p className="text-muted">Securely opening your message…</p>
        )}
      </div>
    </main>
  );
}
