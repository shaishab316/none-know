'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FiInbox, FiSend } from 'react-icons/fi';
import CreateForm from './CreateForm';
import CreateInbox from './inbox/CreateInbox';
import TourButton from './Tour';

type Mode = 'send' | 'receive';

const MODES = [
  { mode: 'send', href: '/', label: 'Send', Icon: FiSend },
  { mode: 'receive', href: '/inbox', label: 'Receive', Icon: FiInbox },
] as const;

const COPY: Record<Mode, { title: string; subtitle: string; doc: string }> = {
  send: {
    title: 'Send a secret that deletes itself.',
    subtitle: 'Encrypted here. Read once, then gone.',
    doc: 'Share Passwords Securely: Free Self-Destructing Messages | NoneKnow',
  },
  receive: {
    title: 'Receive a secret only you can open.',
    subtitle: 'Share a link. Unlock with a password or passkey.',
    doc: 'Receive passwords securely: create a private encrypted inbox | NoneKnow',
  },
};

const modeOf = (path: string): Mode => (path.startsWith('/inbox') ? 'receive' : 'send');

/**
 * Send and Receive are one screen. Switching is instant and makes no network
 * request: both forms are already in the page, so the URL just changes. Each
 * route still renders its own mode on the server, so links, refreshes and
 * search engines behave as before. Receive turns dark, like a private window.
 */
export default function ModePage({
  initial,
  below,
}: {
  initial: Mode;
  /** Extra content under the Send form (the FAQ). */
  below?: React.ReactNode;
}) {
  const [mode, setMode] = useState<Mode>(initial);
  const receive = mode === 'receive';
  const copy = COPY[mode];

  // Keep the tab title in step with the visible mode.
  useEffect(() => {
    document.title = copy.doc;
  }, [copy.doc]);

  // Back / forward between the two URLs.
  useEffect(() => {
    const onPop = () => {
      setMode(modeOf(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function go(e: React.MouseEvent, m: Mode, href: string) {
    // Let the browser handle new-tab clicks and modifier keys as usual.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (m === mode) return;
    setMode(m);
    window.history.pushState(null, '', href);
  }

  return (
    <div data-mode={receive ? 'private' : 'public'}>
      <section className="mx-auto max-w-5xl px-5 pb-6 pt-2 sm:px-8 lg:pt-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center">
          <span aria-hidden="true" />
          <nav aria-label="Mode" data-tour="mode" className="flex justify-center">
            <ul className="flex gap-1 rounded-xl border border-line bg-surface-2 p-1">
              {MODES.map(({ mode: m, href, label, Icon }) => (
                <li key={m}>
                  <Link
                    href={href}
                    prefetch={false}
                    onClick={(e) => go(e, m, href)}
                    aria-current={m === mode ? 'page' : undefined}
                    className={`flex min-h-11 items-center gap-2 rounded-lg px-5 text-sm font-medium transition-colors ${
                      m === mode ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="justify-self-end">
            <TourButton mode={mode} />
          </div>
        </div>

        <div
          className={`mt-8 grid gap-8 lg:mt-10 lg:items-center lg:gap-14 ${
            receive ? 'lg:grid-cols-[26rem_1fr]' : 'lg:grid-cols-[1fr_26rem]'
          }`}
        >
          <div key={`copy-${mode}`} className={`rise ${receive ? 'lg:order-2' : ''}`}>
            <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
              {copy.title}
            </h1>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-muted">
              {copy.subtitle}
            </p>
          </div>
          <div
            key={`card-${mode}`}
            className={`fade rounded-2xl border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_30px_rgba(15,23,42,0.04)] ${
              receive ? 'lg:order-1' : ''
            }`}
          >
            {receive ? <CreateInbox /> : <CreateForm />}
          </div>
        </div>
      </section>

      {!receive && below}
    </div>
  );
}
