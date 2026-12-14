'use client';

import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { trpc } from '@/utils/trpc';
import { encryptForSharing } from '@/lib/crypto-client';

const ROTATE_MS = 30_000;
const MAX_SHOW_MS = 5 * 60_000;

/**
 * Apple-Pay-style rotating QR. The QR never contains the real link: it holds
 * a single-use handoff that expires in seconds and is replaced every 30s, so
 * a screenshot or photo of it goes stale almost immediately.
 */
export default function RotatingQr({
  link,
  messageId,
}: {
  link: string;
  messageId: string;
}) {
  const [qr, setQr] = useState('');
  const [nextAt, setNextAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState('');

  const { mutateAsync } = trpc.handoff.create.useMutation();
  const createRef = useRef(mutateAsync);
  useEffect(() => {
    createRef.current = mutateAsync;
  });

  useEffect(() => {
    if (paused) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();

    async function rotate() {
      if (stopped) return;
      if (Date.now() - startedAt > MAX_SHOW_MS) {
        setPaused(true);
        return;
      }
      try {
        const { cipher, key } = await encryptForSharing(link);
        const { id } = await createRef.current({ messageId, cipher });
        if (stopped) return;
        setQr(`${window.location.origin}/h/${id}#${key}`);
        setNextAt(Date.now() + ROTATE_MS);
        setError('');
        timer = setTimeout(rotate, ROTATE_MS);
      } catch {
        if (stopped) return;
        setQr('');
        setError(
          'Couldn’t create a QR code. The message may already have been read or expired.',
        );
      }
    }
    rotate();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [link, messageId, paused]);

  useEffect(() => {
    if (!nextAt) return;
    const tick = () =>
      setSecondsLeft(Math.max(0, Math.ceil((nextAt - Date.now()) / 1000)));
    tick();
    const i = setInterval(tick, 500);
    return () => clearInterval(i);
  }, [nextAt]);

  if (error) {
    return <p role="alert" className="text-center text-sm text-danger">{error}</p>;
  }

  if (paused) {
    return (
      <div className="text-center">
        <p className="text-sm text-muted">QR paused for safety.</p>
        <button
          type="button"
          onClick={() => setPaused(false)}
          className="mt-2 text-sm font-medium text-brand underline"
        >
          Show a new QR code
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="rounded-xl bg-white p-4">
        {qr ? (
          <QRCodeSVG value={qr} size={208} level="M" marginSize={0} />
        ) : (
          <div className="h-52 w-52 animate-pulse rounded bg-neutral-200" />
        )}
      </div>
      <div className="h-1.5 w-52 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
        <div
          key={nextAt}
          className="h-full rounded-full bg-brand"
          style={{
            width: '0%',
            animation: `qr-fill ${ROTATE_MS}ms linear forwards`,
          }}
        />
      </div>
      <p className="text-center text-xs text-muted" aria-live="off">
        Refreshes in {secondsLeft}s. Each code works once, and a screenshot
        expires within seconds. Only show it to the recipient.
      </p>
    </div>
  );
}
