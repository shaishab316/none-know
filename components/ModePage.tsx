import Link from 'next/link';
import { ViewTransition } from 'react';
import { FiInbox, FiSend } from 'react-icons/fi';
import TourButton from './Tour';

type Mode = 'send' | 'receive';

const MODES = [
  { mode: 'send', href: '/', label: 'Send', Icon: FiSend },
  { mode: 'receive', href: '/inbox', label: 'Receive', Icon: FiInbox },
] as const;

/**
 * One layout for both tools. The switch stays put; the card swaps sides and
 * Receive turns dark, like a private window. Both pages name the same
 * elements, so navigating between them animates as a single morph.
 */
export default function ModePage({
  mode,
  title,
  subtitle,
  children,
}: {
  mode: Mode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const receive = mode === 'receive';
  return (
    <div data-mode={receive ? 'private' : 'public'}>
      <section className="mx-auto max-w-5xl px-5 pb-8 pt-10 sm:px-8 lg:pt-16">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center">
        <span aria-hidden="true" />
        <nav aria-label="Mode" data-tour="mode" className="flex justify-center">
          <ViewTransition name="mode-switch" share="morph" default="none">
            <ul className="flex gap-1 rounded-xl bg-surface-2 p-1">
              {MODES.map(({ mode: m, href, label, Icon }) => (
                <li key={m}>
                  <Link
                    href={href}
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
          </ViewTransition>
        </nav>
        <div className="justify-self-end">
          <TourButton mode={mode} />
        </div>
        </div>

        <div
          className={`mt-14 grid gap-14 lg:items-center lg:gap-20 lg:mt-20 ${
            receive ? 'lg:grid-cols-[26rem_1fr]' : 'lg:grid-cols-[1fr_26rem]'
          }`}
        >
          <ViewTransition name="mode-copy" share="morph" default="none">
            <div className={receive ? 'lg:order-2' : ''}>
              <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl">
                {title}
              </h1>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
                {subtitle}
              </p>
            </div>
          </ViewTransition>
          <ViewTransition name="mode-card" share="morph" default="none">
            <div
              className={`rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8 ${
                receive ? 'lg:order-1' : ''
              }`}
            >
              {children}
            </div>
          </ViewTransition>
        </div>
      </section>
    </div>
  );
}
