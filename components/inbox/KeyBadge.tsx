'use client';

import { useState } from 'react';
import { FiCheck, FiChevronDown, FiCopy } from 'react-icons/fi';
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
 * When it does, this is one quiet line (tap for the fingerprint). When it
 * doesn't, it stays open and loud: the sender should check before sending.
 */
export default function KeyBadge({
  verified,
  fingerprint,
}: {
  verified: boolean;
  fingerprint: string;
}) {
  const [open, setOpen] = useState(!verified);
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

  const Icon = verified ? LuShieldCheck : LuShieldAlert;

  return (
    <div
      className={`rounded-xl border ${
        verified ? 'border-brand/25 bg-brand-soft' : 'border-danger/30 bg-danger-soft'
      }`}
    >
      <button
        type="button"
        onClick={() => verified && setOpen((o) => !o)}
        aria-expanded={verified ? open : undefined}
        className={`flex min-h-12 w-full items-center gap-3 px-3.5 text-left ${
          verified ? 'cursor-pointer' : 'cursor-default'
        }`}
      >
        <Icon
          className={`h-5 w-5 shrink-0 ${verified ? 'text-brand' : 'text-danger'}`}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1">
          <span className="font-medium text-fg">
            {verified ? 'Verified inbox' : 'Not verified'}
          </span>
          <span className="hidden text-sm text-muted sm:inline">
            {' · '}
            {verified ? 'key matches your link' : 'confirm this code with the owner'}
          </span>
          {!verified && (
            <span className="block text-sm text-muted sm:hidden">Confirm this code with the owner</span>
          )}
        </span>
        {verified && (
          <FiChevronDown
            className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        )}
      </button>
      {open && (
        <div className="flex items-start justify-between gap-2 px-3.5 pb-3.5">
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
      )}
    </div>
  );
}
