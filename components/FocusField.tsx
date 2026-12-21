'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FiCheck } from 'react-icons/fi';

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const DURATION = 320;

type Box = { top: number; left: number; width: number; height: number };
const FULL = { top: '0px', left: '0px', width: '100vw', height: '100dvh' };

/**
 * A textarea that grows into a full-screen writing space when you focus it,
 * and shrinks back on Done or Esc. It is the same element throughout, so the
 * caret and text never reset. The box animates from its exact on-page
 * position (FLIP), and a placeholder holds the layout so nothing jumps.
 *
 * It is `position: fixed`, so no ancestor may have a transform, filter or
 * backdrop-filter (that would make "full screen" mean "full ancestor").
 */
export default function FocusField({
  id,
  label,
  meta,
  value,
  onChange,
  placeholder,
  invalid,
  describedBy,
  maxLength,
}: {
  id: string;
  label: string;
  /** Shown beside the label, e.g. a size counter. */
  meta?: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  maxLength?: number;
}) {
  const [open, setOpen] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const from = useRef<Box | null>(null);
  const [lockedH, setLockedH] = useState(0);
  const closing = useRef(false);

  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const px = (b: Box) => ({
    top: `${b.top}px`,
    left: `${b.left}px`,
    width: `${b.width}px`,
    height: `${b.height}px`,
  });

  function expand() {
    if (open || closing.current || !panel.current) return;
    const r = panel.current.getBoundingClientRect();
    from.current = { top: r.top, left: r.left, width: r.width, height: r.height };
    setLockedH(r.height);
    setOpen(true);
  }

  function collapse() {
    const el = panel.current;
    if (!open || closing.current || !el) return;
    area.current?.blur();
    if (still() || !holder.current) return setOpen(false);
    closing.current = true;
    const r = holder.current.getBoundingClientRect();
    el.animate(
      [
        { ...FULL, padding: '2rem' },
        { ...px({ top: r.top, left: r.left, width: r.width, height: r.height }), padding: '0rem' },
      ],
      { duration: DURATION, easing: EASE, fill: 'forwards' },
    ).onfinish = () => {
      closing.current = false;
      setOpen(false);
      holder.current?.focus({ preventScroll: true });
    };
  }

  // Play the grow animation right after the panel becomes fixed-position.
  // When it closes, drop the held end state of the shrink animation in the
  // same frame the DOM changes, so a later open starts clean.
  useLayoutEffect(() => {
    const el = panel.current;
    const start = from.current;
    if (!open) {
      el?.getAnimations().forEach((a) => a.cancel());
      return;
    }
    if (!el || !start || still()) return;
    el.animate(
      [
        { ...px(start), padding: '0rem', backgroundColor: 'rgba(0,0,0,0)' },
        { ...FULL, padding: '2rem', backgroundColor: 'var(--bg)' },
      ],
      { duration: DURATION, easing: EASE },
    );
  }, [open]);

  // While open: no background scroll, and the caret is ready to type.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    area.current?.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <div
      ref={holder}
      tabIndex={-1}
      style={open ? { height: lockedH } : undefined}
      className="outline-none"
    >
      <div
        ref={panel}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
        aria-label={open ? `${label}, full screen` : undefined}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && open) {
            e.stopPropagation();
            collapse();
          }
        }}
        style={open ? { position: 'fixed', ...FULL, padding: '2rem' } : undefined}
        className={open ? 'z-50 flex flex-col bg-bg' : ''}
      >
        <div
          className={`flex flex-1 flex-col ${open ? 'mx-auto w-full max-w-3xl' : ''}`}
        >
          <div className="mb-2 flex items-center justify-between gap-4">
            <label htmlFor={id} className="text-sm font-medium">
              {label}
            </label>
            <div className="flex items-center gap-4">
              <span className="text-xs tabular-nums">{meta}</span>
              {open && (
                <button
                  type="button"
                  onClick={collapse}
                  className="flex min-h-11 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-fg hover:bg-brand-hover"
                >
                  <FiCheck aria-hidden="true" /> Done
                  <kbd className="hidden rounded bg-brand-fg/15 px-1.5 text-xs font-normal sm:inline">
                    Esc
                  </kbd>
                </button>
              )}
            </div>
          </div>
          <textarea
            ref={area}
            id={id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={expand}
            onClick={expand}
            rows={open ? undefined : 5}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            maxLength={maxLength}
            required
            spellCheck={false}
            autoComplete="off"
            placeholder={placeholder}
            className={`w-full rounded-lg border border-line bg-bg px-4 py-3.5 transition-colors placeholder:text-muted/70 outline-none focus:border-brand focus:ring-2 focus:ring-brand/30 ${
              open
                ? 'flex-1 resize-none bg-surface text-lg leading-relaxed'
                : 'resize-y text-[15px] focus:bg-surface'
            }`}
          />
        </div>
      </div>
    </div>
  );
}
