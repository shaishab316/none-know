'use client';

import { useState } from 'react';
import { FiCheck, FiCopy } from 'react-icons/fi';
import { LuShieldAlert, LuShieldCheck } from 'react-icons/lu';

/** "368F 2490 03A1 …" as separate code blocks, easy to read aloud and compare. */
export function Fingerprint({ value }: { value: string }) {
  return (
    <span className="flex flex-wrap gap-1.5" aria-label={`Fingerprint ${value}`} role="text">
      {value.split(' ').map((g, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="rounded-md border border-line bg-surface px-2 py-1 font-mono text-xs tracking-wider tabular-nums text-fg"
        >
          {g}
        </span>
      ))}
    </span>
  );
}

/**
 * Whether the inbox key matches the one pinned in the sender's link.
 * Verified: one quiet line, with the fingerprint on the right (tap to copy).
 * Not verified: open and loud, since the sender should check before sending.
 */
export default function KeyBadge({
  verified,
  fingerprint,
}: {
  verified: boolean;
  fingerprint: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(fingerprint);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  }

  if (verified) {
    return (
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg border border-line px-3.5 py-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <LuShieldCheck className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          Verified inbox
        </span>
        <button
          type="button"
          onClick={copy}
          title="Key fingerprint. Click to copy"
          aria-label={copied ? 'Fingerprint copied' : `Copy fingerprint ${fingerprint}`}
          className="flex items-center gap-1.5 rounded font-mono text-xs tracking-wider text-muted tabular-nums hover:text-fg"
        >
          {copied ? (
            <>
              <FiCheck className="text-brand" aria-hidden="true" /> Copied
            </>
          ) : (
            fingerprint
          )}
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-danger/30 bg-danger-soft p-3.5">
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <LuShieldAlert className="h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
        <span className="font-medium text-fg">Not verified</span>
        <span className="text-sm text-muted">· confirm this code with the owner</span>
      </p>
      <div className="mt-3 flex items-start justify-between gap-2">
        <Fingerprint value={fingerprint} />
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? 'Fingerprint copied' : 'Copy fingerprint'}
          className="-mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-fg"
        >
          {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
