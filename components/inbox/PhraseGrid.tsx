'use client';

import { useState } from 'react';
import { FiAlertTriangle, FiCheck, FiCopy, FiEye, FiEyeOff } from 'react-icons/fi';

/**
 * The 24 words, numbered. Blurred until revealed so a glance over your
 * shoulder (or a screen share) doesn't give them away.
 */
export default function PhraseGrid({ words }: { words: string[] }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(words.join(' '));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the words are on screen */
    }
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <ol
          aria-label="Recovery phrase"
          className={`grid grid-cols-3 gap-2 transition-[filter] duration-300 sm:grid-cols-4 ${
            shown ? '' : 'select-none blur-md'
          }`}
        >
          {words.map((w, i) => (
            <li
              key={i}
              className="flex items-baseline gap-2 rounded-lg border border-line bg-bg px-3 py-2.5 font-mono text-sm"
            >
              <span className="w-5 text-right text-xs text-muted tabular-nums">{i + 1}</span>
              <span>{w}</span>
            </li>
          ))}
        </ol>
        {!shown && (
          <button
            type="button"
            onClick={() => setShown(true)}
            className="absolute inset-0 flex items-center justify-center gap-2 text-sm font-medium"
          >
            <FiEye aria-hidden="true" /> Tap to reveal
          </button>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={copy}
          disabled={!shown}
          className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-2 disabled:opacity-50"
        >
          {copied ? <FiCheck aria-hidden="true" /> : <FiCopy aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        {shown && (
          <button
            type="button"
            onClick={() => setShown(false)}
            className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium hover:bg-surface-2"
          >
            <FiEyeOff aria-hidden="true" /> Hide
          </button>
        )}
      </div>

      <p className="flex gap-3 rounded-lg bg-danger-soft p-3.5 text-sm text-danger">
        <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Write these down in order and keep them offline. Anyone with these
          words can open your inbox. They are shown once.
        </span>
      </p>
    </div>
  );
}
