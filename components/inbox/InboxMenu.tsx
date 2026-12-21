'use client';

import { useEffect, useRef, useState } from 'react';
import { FiMoreHorizontal } from 'react-icons/fi';

/**
 * The "⋯" button in the inbox header. Settings and rare actions live here so the
 * page itself is just the messages. Closes on outside click, Esc, or `close()`.
 */
export default function InboxMenu({
  children,
}: {
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="More"
        title="More"
        className="flex h-11 w-11 items-center justify-center rounded-lg border border-line hover:bg-surface-2"
      >
        <FiMoreHorizontal aria-hidden="true" />
      </button>
      {open && (
        <div className="pop absolute right-0 top-full z-30 mt-2 w-72 divide-y divide-line overflow-hidden rounded-xl border border-line bg-bg shadow-lg">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** One full-width row in the menu. */
export const menuRow =
  'flex min-h-12 w-full items-center gap-3 px-4 text-left text-sm hover:bg-surface-2';
