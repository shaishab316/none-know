'use client';

import { useId, useState, useSyncExternalStore } from 'react';
import type { IconType } from 'react-icons';
import {
  FiCheck,
  FiChevronDown,
  FiClock,
  FiCode,
  FiCpu,
  FiEye,
  FiEyeOff,
  FiGlobe,
  FiHash,
  FiInbox,
  FiKey,
  FiLock,
  FiShield,
} from 'react-icons/fi';
import { describeMinutes } from './Limits';
import {
  getLog,
  getServerLog,
  subscribeToLog,
  type LoggedField,
  type LoggedRequest,
} from '@/lib/request-log';
import { formatBytes } from '@/lib/limits';

export type Preview = { path: string; fields: LoggedField[] };

type Kind = 'encrypted' | 'public' | 'setting' | 'token';

const KIND: Record<Kind, { label: string; cls: string }> = {
  encrypted: { label: 'Encrypted', cls: 'bg-brand-soft text-brand' },
  public: { label: 'Public', cls: 'bg-surface-2 text-muted' },
  setting: { label: 'Setting', cls: 'bg-surface-2 text-muted' },
  token: { label: 'Token', cls: 'bg-surface-2 text-muted' },
};

const bytes = (f: LoggedField) => formatBytes(Math.round(((f.len ?? 0) * 3) / 4));
const plural = (n: number | undefined, one: string, many: string) =>
  `${n ?? 0} ${n === 1 ? one : many}`;

/** Plain-language description of every field the app can send. */
const META: Record<
  string,
  { Icon: IconType; label: string; kind: Kind; note: string; show: (f: LoggedField) => string }
> = {
  cipher: { Icon: FiLock, label: 'Your message', kind: 'encrypted', note: 'Scrambled. Only the link’s key opens it', show: bytes },
  maxView: { Icon: FiEye, label: 'View limit', kind: 'setting', note: 'Deleted after this many opens', show: (f) => plural(f.num, 'view', 'views') },
  expiresInMinutes: { Icon: FiClock, label: 'Lifetime', kind: 'setting', note: 'Deleted after this long', show: (f) => (f.num ? describeMinutes(f.num) : '—') },
  captchaToken: { Icon: FiShield, label: 'Human check', kind: 'token', note: 'One-time proof you’re not a bot', show: () => 'hidden' },
  publicKey: { Icon: FiKey, label: 'Public key', kind: 'public', note: 'Safe to share. Lets people write to you', show: bytes },
  wrappedPrivateKey: { Icon: FiLock, label: 'Locked private key', kind: 'encrypted', note: 'Only you can unlock it', show: bytes },
  method: { Icon: FiKey, label: 'Lock type', kind: 'setting', note: 'How you unlock the inbox', show: (f) => f.value.replace(/"/g, '') },
  salt: { Icon: FiHash, label: 'Salt', kind: 'public', note: 'Random. Makes guessing slower', show: bytes },
  iterations: { Icon: FiCpu, label: 'Hardening', kind: 'setting', note: 'Slows down password guessing', show: (f) => (f.num ? `${f.num.toLocaleString()} rounds` : '—') },
  authToken: { Icon: FiShield, label: 'Inbox proof', kind: 'token', note: 'Proves ownership. Can’t reveal your password', show: () => 'hidden' },
  maxMessages: { Icon: FiInbox, label: 'Message limit', kind: 'setting', note: 'Inbox closes when full', show: (f) => plural(f.num, 'message', 'messages') },
  id: { Icon: FiHash, label: 'Inbox ID', kind: 'public', note: 'Which inbox this goes to', show: () => 'from link' },
  ephemeralPublicKey: { Icon: FiKey, label: 'One-time key', kind: 'public', note: 'Used once so only the owner can decrypt', show: bytes },
};

function Row({ f, i }: { f: LoggedField; i: number }) {
  const m = META[f.name] ?? {
    Icon: FiHash,
    label: f.name,
    kind: 'setting' as Kind,
    note: '',
    show: () => f.value,
  };
  const k = KIND[m.kind];
  return (
    <li
      className="rise flex items-center gap-3 py-3"
      style={{ '--i': i } as React.CSSProperties}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-bg">
        <m.Icon
          className={`h-4 w-4 ${m.kind === 'encrypted' ? 'text-brand' : 'text-muted'}`}
          aria-hidden="true"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{m.label}</span>
        {m.note && <span className="block text-xs text-muted">{m.note}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-xs font-medium tabular-nums">{m.show(f)}</span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${k.cls}`}>
          {k.label}
        </span>
      </span>
    </li>
  );
}

/**
 * "What the server receives": every field as an icon row with a plain
 * name, a size or value, and a badge. Before you send it shows the request
 * your inputs will make; afterwards, the request the page really made.
 * The raw request stays one click away for anyone who wants it.
 */
export default function ServerView({
  preview,
  stays,
}: {
  preview: Preview;
  stays: string[];
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState(false);
  const log = useSyncExternalStore(subscribeToLog, getLog, getServerLog);
  const last: LoggedRequest | undefined = log.find((e) =>
    e.path.startsWith(preview.path.split('.')[0] + '.'),
  );
  const shown = last ?? preview;
  const sent = last?.status === 'sending' || last?.status === 'ok';

  return (
    <div data-tour="server" className="rounded-lg border border-line text-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-12 w-full items-center gap-3 px-4 text-left"
      >
        <FiEye className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <span className="flex-1">Server receives</span>
        <span className="flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-medium text-brand">
          <FiLock className="h-3 w-3" aria-hidden="true" />
          Nothing readable
        </span>
        <FiChevronDown
          className={`h-4 w-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div id={id} hidden={!open} className="border-t border-line px-4 pb-4">
        <p className="flex items-center gap-2 pt-4 text-xs font-medium uppercase tracking-wide text-muted">
          {sent ? (
            <FiCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          ) : (
            <FiGlobe className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {sent ? 'Sent just now' : 'Goes to the server'}
        </p>
        <ul className="divide-y divide-line">
          {shown.fields.map((f, i) => (
            <Row key={f.name} f={f} i={i} />
          ))}
        </ul>

        <p className="mt-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted">
          <FiEyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          Stays on your device
        </p>
        <ul className="mt-3 space-y-2">
          {stays.map((s) => (
            <li key={s} className="flex items-start gap-3">
              <FiEyeOff className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              <span>{s}</span>
            </li>
          ))}
        </ul>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4 text-xs text-muted">
          <span className="flex items-center gap-2">
            <FiGlobe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Your IP is visible to any site. We keep a hash for rate limits for under an hour.
          </span>
          <button
            type="button"
            aria-expanded={raw}
            onClick={() => setRaw((v) => !v)}
            className="flex min-h-9 shrink-0 items-center gap-1.5 font-medium text-brand hover:underline"
          >
            <FiCode className="h-3.5 w-3.5" aria-hidden="true" />
            {raw ? 'Hide raw' : 'Raw'}
          </button>
        </div>

        {raw && (
          <div className="pop mt-3 rounded-lg bg-bg p-3.5">
            <p className="mb-2 font-mono text-xs text-muted">{shown.path}</p>
            <dl className="space-y-1.5 font-mono text-[12px] leading-relaxed">
              {shown.fields.map((f) => (
                <div key={f.name} className="break-all">
                  <dt className="inline text-muted">{f.name}: </dt>
                  <dd className="inline">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
