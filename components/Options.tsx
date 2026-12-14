'use client';

import { useId, useState } from 'react';
import { FiChevronDown, FiSliders } from 'react-icons/fi';

/**
 * Progressive disclosure: the form shows its sensible defaults as one
 * sentence, and the fields only appear when someone wants to change them.
 * Children stay mounted (just hidden) so their values are never lost.
 */
export default function Options({
  summary,
  invalid = false,
  children,
}: {
  summary: string;
  invalid?: boolean;
  children: React.ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const shown = open || invalid;

  return (
    <div className="rounded-lg border border-line">
      <button
        type="button"
        aria-expanded={shown}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-sm"
      >
        <FiSliders className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <span className={`flex-1 ${invalid ? 'text-danger' : ''}`}>{summary}</span>
        <span className="flex items-center gap-1 font-medium text-brand">
          {shown ? 'Done' : 'Change'}
          <FiChevronDown
            className={`h-4 w-4 transition-transform ${shown ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </span>
      </button>
      <div id={id} hidden={!shown} className="space-y-6 border-t border-line p-4">
        {children}
      </div>
    </div>
  );
}
