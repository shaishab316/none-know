'use client';

import * as RadixSelect from '@radix-ui/react-select';
import { FiCheck, FiChevronDown } from 'react-icons/fi';

export type Option<T extends string> = { value: T; label: string };

/**
 * A styled dropdown (Radix Select) in place of the native <select>: the same
 * look in every browser and OS, full keyboard support, type-to-jump, and a
 * list that matches the page theme.
 */
export default function Select<T extends string>({
  value,
  onChange,
  options,
  label,
  className = '',
}: {
  value: T;
  onChange: (v: T) => void;
  options: readonly Option<T>[];
  /** Accessible name, since there is no visible label. */
  label: string;
  className?: string;
}) {
  return (
    <RadixSelect.Root value={value} onValueChange={(v) => onChange(v as T)}>
      <RadixSelect.Trigger
        aria-label={label}
        className={`flex h-full min-h-11 cursor-pointer items-center justify-between gap-2 px-3 text-base font-medium outline-none! transition-colors hover:bg-surface-2 focus-visible:bg-surface-2 data-[state=open]:bg-surface-2 ${className}`}
      >
        <RadixSelect.Value />
        <RadixSelect.Icon>
          <FiChevronDown className="h-4 w-4 text-muted" aria-hidden="true" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>

      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={6}
          collisionPadding={12}
          className="select-pop z-[60] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-line bg-surface p-1 text-fg shadow-[0_12px_40px_rgba(15,23,42,0.18)]"
        >
          <RadixSelect.Viewport>
            {options.map((o) => (
              <RadixSelect.Item
                key={o.value}
                value={o.value}
                className="flex min-h-10 cursor-pointer select-none items-center justify-between gap-6 rounded-lg px-3 text-base outline-none! data-[highlighted]:bg-surface-2 data-[state=checked]:font-semibold"
              >
                <RadixSelect.ItemText>{o.label}</RadixSelect.ItemText>
                <RadixSelect.ItemIndicator>
                  <FiCheck className="h-4 w-4 text-brand" aria-hidden="true" />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
