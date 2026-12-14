'use client';

import { useId, useState } from 'react';
import { FiMinus, FiPlus } from 'react-icons/fi';

/** Typeable number field with − / + buttons. Reports a clamped integer. */
export default function NumberStepper({
  label,
  value,
  onChange,
  min,
  max,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  suffix: (n: number) => string;
}) {
  const id = useId();
  // While typing we keep the raw text, so clearing the field to retype works.
  const [draft, setDraft] = useState<string | null>(null);

  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n)));
  const step = (d: number) => {
    setDraft(null);
    onChange(clamp(value + d));
  };

  return (
    <div>
      <label htmlFor={id} className="mb-3 block text-sm font-medium">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => step(-1)}
          disabled={value <= min}
          aria-label={`Decrease ${label}`}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-line hover:bg-surface-2 disabled:opacity-40"
        >
          <FiMinus aria-hidden="true" />
        </button>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={draft ?? String(value)}
          onChange={(e) => {
            const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
            if (raw === '') return setDraft('');
            const n = clamp(Number(raw));
            // Show the clamped value right away so 500 can't linger as "500".
            setDraft(String(n));
            onChange(n);
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              step(e.key === 'ArrowUp' ? 1 : -1);
            }
          }}
          className="h-12 w-20 rounded-lg border border-line bg-bg text-center text-base font-medium tabular-nums transition-colors focus:border-brand focus:bg-surface"
        />
        <button
          type="button"
          onClick={() => step(1)}
          disabled={value >= max}
          aria-label={`Increase ${label}`}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-line hover:bg-surface-2 disabled:opacity-40"
        >
          <FiPlus aria-hidden="true" />
        </button>
        <span className="ml-1 text-sm text-muted" aria-live="polite">
          {suffix(value)}
        </span>
      </div>
    </div>
  );
}
