'use client';

import { FiCheck } from 'react-icons/fi';

/** A bordered box that stacks check rows with hairline dividers. */
export function CheckGroup({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-xl border border-line">
      {children}
    </div>
  );
}

/** One full-width, tap-anywhere row with a custom checkbox. */
export function CheckRow({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3.5 text-sm text-muted transition-colors hover:bg-surface-2">
      <span className="relative flex h-5 w-5 shrink-0">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer h-5 w-5 cursor-pointer appearance-none rounded border border-line bg-bg transition-colors checked:border-brand checked:bg-brand"
        />
        <FiCheck
          className="pointer-events-none absolute inset-0 m-auto h-3.5 w-3.5 text-brand-fg opacity-0 peer-checked:opacity-100"
          aria-hidden="true"
        />
      </span>
      <span className="flex items-center gap-2">{children}</span>
    </label>
  );
}
