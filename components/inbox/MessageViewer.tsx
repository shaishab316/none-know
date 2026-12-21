'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiCheck, FiCopy, FiX } from 'react-icons/fi';

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const DURATION = 320;

type Box = { top: number; left: number; width: number; height: number };

const px = (b: Box) => ({
  top: `${b.top}px`,
  left: `${b.left}px`,
  width: `${b.width}px`,
  height: `${b.height}px`,
  borderRadius: '12px',
});
const FULL = { top: '0px', left: '0px', width: '100vw', height: '100dvh', borderRadius: '0px' };

/**
 * One message, full screen. It grows out of the card that was clicked and
 * shrinks back into it on Close or Esc, like the writing space on the send page.
 * Rendered in a portal so no ancestor transform can trap `position: fixed`.
 */
export default function MessageViewer({
  text,
  meta,
  from,
  onClose,
}: {
  text: string;
  /** Name, IP and time, as shown on the card. */
  meta: React.ReactNode;
  /** The card's on-screen box to grow from, and to return focus to. */
  from: HTMLElement | null;
  onClose: () => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const [copied, setCopied] = useState(false);

  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const box = (): Box | null => {
    const r = from?.getBoundingClientRect();
    return r ? { top: r.top, left: r.left, width: r.width, height: r.height } : null;
  };

  useLayoutEffect(() => {
    const start = box();
    if (!panel.current || !start || still()) return;
    panel.current.animate([px(start), FULL], { duration: DURATION, easing: EASE });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function close() {
    const el = panel.current;
    const end = box();
    if (closing.current) return;
    const done = () => {
      onClose();
      from?.focus({ preventScroll: true });
    };
    if (!el || !end || still()) return done();
    closing.current = true;
    el.animate([FULL, px(end)], { duration: DURATION, easing: EASE, fill: 'forwards' }).onfinish =
      done;
  }

  // No background scroll; Esc closes; focus starts on Close.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  }

  return createPortal(
    <div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label="Message"
      style={{ position: 'fixed', ...FULL }}
      className="z-50 flex flex-col overflow-hidden bg-bg"
    >
      <div className="border-b border-line">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <div className="min-w-0 text-sm">{meta}</div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={copy}
              className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-3.5 text-sm font-medium hover:bg-surface-2"
            >
              {copied ? <FiCheck className="text-brand" aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
              <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              ref={closeBtn}
              type="button"
              onClick={close}
              aria-label="Close"
              className="flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-fg hover:bg-brand-hover"
            >
              <FiX aria-hidden="true" />
              <span className="hidden sm:inline">Close</span>
              <kbd className="hidden rounded bg-brand-fg/15 px-1.5 text-xs font-normal sm:inline">
                Esc
              </kbd>
            </button>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-auto">
        <p className="mx-auto w-full max-w-3xl whitespace-pre-wrap break-words px-5 py-6 font-mono text-[15px] leading-relaxed sm:px-8 sm:text-lg">
          {text}
        </p>
      </div>
    </div>,
    document.body,
  );
}
