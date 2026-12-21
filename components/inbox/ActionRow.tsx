'use client';

import { useState } from 'react';
import type { IconType } from 'react-icons';
import { FiCheck, FiCopy } from 'react-icons/fi';

/**
 * One step of a checklist: icon, a short title, one hint, one button.
 * Pass `copyValue` for a Copy button (the value is never shown unless the
 * clipboard is blocked), or `action` for any other button.
 */
export default function ActionRow({
  icon: Icon,
  title,
  hint,
  copyValue,
  action,
}: {
  icon: IconType;
  title: string;
  hint?: string;
  copyValue?: string;
  action?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const [blocked, setBlocked] = useState(false);

  async function copy() {
    if (!copyValue) return;
    try {
      await navigator.clipboard.writeText(copyValue);
      setCopied(true);
      setBlocked(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setBlocked(true); // clipboard blocked: show the text so it can be selected
    }
  }

  return (
    <div className="rounded-xl border border-line bg-bg p-3.5">
      <div className="flex items-center gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-tight">{title}</p>
          {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
        </div>
        {copyValue ? (
          <button
            type="button"
            onClick={copy}
            className="flex min-h-11 min-w-[5.75rem] shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-fg hover:bg-brand-hover"
          >
            {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        ) : (
          action
        )}
      </div>
      {blocked && copyValue && (
        <input
          readOnly
          value={copyValue}
          aria-label={title}
          onFocus={(e) => e.currentTarget.select()}
          className="mt-3 w-full rounded-lg border border-line bg-surface-2 px-3 py-2.5 font-mono text-xs"
        />
      )}
    </div>
  );
}
