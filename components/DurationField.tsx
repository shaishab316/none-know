'use client';

import { useId, useState } from 'react';

const UNITS = [
  { key: 'minutes', label: 'minutes', per: 1 },
  { key: 'hours', label: 'hours', per: 60 },
  { key: 'days', label: 'days', per: 1440 },
] as const;

type Unit = (typeof UNITS)[number];

export function describeMinutes(m: number) {
  if (m % 1440 === 0) return `${m / 1440} day${m === 1440 ? '' : 's'}`;
  if (m % 60 === 0) return `${m / 60} hour${m === 60 ? '' : 's'}`;
  return `${m} minute${m === 1 ? '' : 's'}`;
}

function bestUnit(m: number): Unit {
  return [...UNITS].reverse().find((u) => m % u.per === 0) ?? UNITS[0];
}

/**
 * A length of time typed as number + unit. Reports minutes, or null while the
 * value is empty or outside [min, max] (so the form can block submit).
 */
export default function DurationField({
  label,
  initialMinutes,
  min,
  max,
  onChange,
}: {
  label: string;
  initialMinutes: number;
  min: number;
  max: number;
  onChange: (minutes: number | null) => void;
}) {
  const id = useId();
  const [unit, setUnit] = useState<Unit>(() => bestUnit(initialMinutes));
  const [amount, setAmount] = useState(() =>
    String(initialMinutes / bestUnit(initialMinutes).per),
  );

  const minutes = amount === '' ? null : Number(amount) * unit.per;
  const valid = minutes !== null && minutes >= min && minutes <= max;
  const error = valid
    ? ''
    : amount === ''
      ? 'Enter a number.'
      : minutes! < min
        ? `At least ${describeMinutes(min)}.`
        : `At most ${describeMinutes(max)}.`;

  function update(nextAmount: string, nextUnit: Unit) {
    setAmount(nextAmount);
    setUnit(nextUnit);
    const m = nextAmount === '' ? null : Number(nextAmount) * nextUnit.per;
    onChange(m !== null && m >= min && m <= max ? m : null);
  }

  return (
    <div>
      <label htmlFor={id} className="mb-3 block text-sm font-medium">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={amount}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : `${id}-err`}
          onChange={(e) => update(e.target.value.replace(/\D/g, '').slice(0, 5), unit)}
          className="h-12 w-24 rounded-lg border border-line bg-bg text-center text-base font-medium tabular-nums transition-colors focus:border-brand focus:bg-surface aria-[invalid=true]:border-danger"
        />
        <select
          aria-label={`${label} unit`}
          value={unit.key}
          onChange={(e) =>
            update(amount, UNITS.find((u) => u.key === e.target.value) ?? UNITS[0])
          }
          className="h-12 rounded-lg border border-line bg-bg px-3 text-base transition-colors focus:border-brand focus:bg-surface"
        >
          {UNITS.map((u) => (
            <option key={u.key} value={u.key}>
              {u.label}
            </option>
          ))}
        </select>
      </div>
      {!valid && (
        <p id={`${id}-err`} role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
