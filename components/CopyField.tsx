'use client';

import { useState } from 'react';
import { FiCheck, FiCopy } from 'react-icons/fi';

export default function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard blocked: the field is still selectable */
    }
  }
  return (
    <div className="flex gap-2">
      <input
        readOnly
        value={value}
        aria-label={label}
        onFocus={(e) => e.currentTarget.select()}
        className="min-w-0 flex-1 rounded-lg border border-line bg-surface-2 px-3.5 py-3 font-mono text-[13px]"
      />
      <button
        type="button"
        onClick={copy}
        className="flex min-h-12 min-w-28 items-center justify-center gap-2 rounded-lg bg-brand px-4 font-semibold text-brand-fg hover:bg-brand-hover"
      >
        {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
        <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  );
}
