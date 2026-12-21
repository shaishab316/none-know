'use client';

import { useId, useState } from 'react';
import Select from './Select';

const UNITS = [
  { key: 'minutes', label: 'minutes', one: 'minute', per: 1 },
  { key: 'hours', label: 'hours', one: 'hour', per: 60 },
  { key: 'days', label: 'days', one: 'day', per: 1440 },
  { key: 'months', label: 'months', one: 'month', per: 43_200 }, // 30 days
  { key: 'years', label: 'years', one: 'year', per: 525_600 }, // 365 days
] as const;
type Unit = (typeof UNITS)[number];

const bestUnit = (m: number): Unit =>
  [...UNITS].reverse().find((u) => m % u.per === 0) ?? UNITS[0];

export function describeMinutes(m: number) {
  const u = bestUnit(m);
  const n = m / u.per;
  return `${n} ${n === 1 ? u.one : u.label}`;
}

const FIELD =
  'h-11 rounded-lg border border-line bg-bg text-base font-medium transition-colors focus:border-brand focus:bg-surface aria-[invalid=true]:border-danger';

/**
 * "Delete after [ 3 ] views or [ 2 ] [days]": the whole setting is one
 * sentence of always-visible fields. Type a number, use ↑/↓, or pick a unit.
 * Reports the count, and the duration in minutes (null while invalid).
 */
export default function Limits({
  lead,
  noun,
  count,
  onCount,
  countMax,
  initialMinutes,
  minMinutes,
  maxMinutes,
  onMinutes,
}: {
  lead: string;
  noun: readonly [string, string];
  count: number;
  onCount: (n: number) => void;
  countMax: number;
  initialMinutes: number;
  minMinutes: number;
  maxMinutes: number;
  onMinutes: (m: number | null) => void;
}) {
  const id = useId();
  const [countDraft, setCountDraft] = useState<string | null>(null);
  const [unit, setUnit] = useState<Unit>(() => bestUnit(initialMinutes));
  const [amount, setAmount] = useState(() =>
    String(initialMinutes / bestUnit(initialMinutes).per),
  );

  const minutes = amount === '' ? null : Number(amount) * unit.per;
  const timeOk = minutes !== null && minutes >= minMinutes && minutes <= maxMinutes;
  const timeError = timeOk
    ? ''
    : minutes === null
      ? 'Enter a time.'
      : minutes < minMinutes
        ? `Time must be at least ${describeMinutes(minMinutes)}.`
        : `Time can be at most ${describeMinutes(maxMinutes)}.`;

  const clampCount = (n: number) => Math.min(countMax, Math.max(1, Math.round(n)));

  function setTime(a: string, u: Unit) {
    setAmount(a);
    setUnit(u);
    const m = a === '' ? null : Number(a) * u.per;
    onMinutes(m !== null && m >= minMinutes && m <= maxMinutes ? m : null);
  }

  return (
    <div>
      <div className="grid grid-cols-[max-content_1fr] items-center gap-x-3 gap-y-3">
        <label htmlFor={`${id}-n`}>{lead}</label>
        <div className="flex items-center gap-3">
          <input
            id={`${id}-n`}
            inputMode="numeric"
            autoComplete="off"
            value={countDraft ?? String(count)}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const raw = e.target.value.replace(/\D/g, '').slice(0, String(countMax).length);
              if (raw === '') return setCountDraft('');
              const n = clampCount(Number(raw));
              setCountDraft(String(n));
              onCount(n);
            }}
            onBlur={() => setCountDraft(null)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
                setCountDraft(null);
                onCount(clampCount(count + (e.key === 'ArrowUp' ? 1 : -1)));
              }
            }}
            style={{ width: `${Math.max(4, String(countMax).length + 2)}ch` }}
            className={`${FIELD} min-w-16 text-center tabular-nums`}
          />
          <span aria-live="polite">{count === 1 ? noun[0] : noun[1]}</span>
        </div>

        <span className="text-muted">or after</span>
        {/* Number and unit share one border, so they read as a single value. */}
        <div
          aria-invalid={!timeOk}
          className="flex h-11 w-fit items-stretch overflow-hidden rounded-lg border border-line bg-bg transition-colors focus-within:border-brand aria-[invalid=true]:border-danger"
        >
          <input
            aria-label="Time limit"
            inputMode="numeric"
            autoComplete="off"
            value={amount}
            aria-invalid={!timeOk}
            aria-describedby={timeOk ? undefined : `${id}-err`}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setTime(e.target.value.replace(/\D/g, '').slice(0, 4), unit)}
            className="w-16 bg-transparent text-center text-base font-medium tabular-nums outline-none focus:bg-surface"
          />
          <span className="w-px bg-line" aria-hidden="true" />
          <Select
            label="Time unit"
            value={unit.key}
            onChange={(k) => setTime(amount, UNITS.find((u) => u.key === k) ?? UNITS[0])}
            options={UNITS.map((u) => ({ value: u.key, label: u.label }))}
            className="min-w-28"
          />
        </div>
      </div>
      {!timeOk && (
        <p id={`${id}-err`} role="alert" className="mt-3 text-sm text-danger">
          {timeError}
        </p>
      )}
    </div>
  );
}
