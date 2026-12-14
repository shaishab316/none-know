'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FiGithub } from 'react-icons/fi';
import Logo from './Logo';
import { REPO_URL } from '@/lib/site';

const LINK =
  'relative z-10 flex min-h-10 items-center gap-2 rounded-lg px-3.5 text-sm transition-colors hover:text-fg focus-visible:text-fg';

const NAV = [
  { href: '/', label: 'Send', main: true },
  { href: '/inbox', label: 'Receive', main: true },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/security', label: 'Security' },
] as const;

type Pill = { x: number; w: number };

/**
 * A floating glass bar. It shrinks once you scroll, tucks away while you
 * scroll down and returns the moment you scroll up, and a highlight glides
 * between links on hover and focus, resting on the current page.
 */
export default function SiteHeader() {
  const path = usePathname();
  // Send / Receive already sit on those two pages as a switch.
  const onModePage = path === '/' || path === '/inbox';

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [pill, setPill] = useState<Pill | null>(null);
  const bar = useRef<HTMLElement>(null);
  const nav = useRef<HTMLElement>(null);
  const hasFocus = useRef(false);

  // Compact + auto-hide, driven by scroll direction.
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 8);
        if (y < 90 || hasFocus.current) setHidden(false);
        else if (y > last + 4) setHidden(true);
        else if (y < last - 4) setHidden(false);
        last = y;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const place = useCallback((key: string | null) => {
    const el = key
      ? nav.current?.querySelector<HTMLElement>(`[data-k="${key}"]`)
      : null;
    setPill(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
  }, []);

  // Rest the highlight on the current page's link.
  const current = NAV.find((n) => n.href === path && !(onModePage && 'main' in n));
  const restKey = current?.href ?? null;
  useLayoutEffect(() => place(restKey), [place, restKey]);

  const hover = (key: string) => ({
    'data-k': key,
    onMouseEnter: () => place(key),
    onFocus: () => place(key),
  });

  return (
    <header
      ref={bar}
      style={{ viewTransitionName: 'site-header' }}
      className="sticky top-0 z-40 h-[84px] px-3 pt-3 sm:px-5"
      onFocusCapture={() => {
        hasFocus.current = true;
        setHidden(false);
      }}
      onBlurCapture={() => {
        hasFocus.current = false;
      }}
    >
      <div
        className={`header-in mx-auto flex max-w-5xl items-center justify-between rounded-2xl border border-line px-3 backdrop-blur-xl transition-all duration-300 ease-out sm:px-4 ${
          scrolled ? 'h-14 bg-surface/85 shadow-[0_8px_30px_rgba(15,23,42,0.06)]' : 'h-16 bg-surface/60 shadow-none'
        } ${hidden ? '-translate-y-[130%]' : 'translate-y-0'}`}
      >
        <Link href="/" className="group flex items-center gap-2.5 font-semibold tracking-tight">
          <Logo className="h-8 w-8 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
          <span className="text-lg">NoneKnow</span>
        </Link>

        <nav
          ref={nav}
          aria-label="Main"
          className="relative flex items-center gap-0.5"
          onMouseLeave={() => place(restKey)}
          onBlur={(e) => {
            if (!nav.current?.contains(e.relatedTarget as Node)) place(restKey);
          }}
        >
          <span
            aria-hidden="true"
            style={{
              transform: `translateX(${pill?.x ?? 0}px)`,
              width: pill?.w ?? 0,
              opacity: pill ? 1 : 0,
            }}
            className="absolute inset-y-0 left-0 my-auto h-10 rounded-lg bg-surface-2 transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
          />
          {NAV.filter((n) => !(onModePage && 'main' in n)).map((n) => {
            const active = path === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? 'page' : undefined}
                {...hover(n.href)}
                className={`${LINK} ${active ? 'font-medium text-fg' : 'text-muted'} ${
                  'main' in n ? '' : 'hidden sm:flex'
                }`}
              >
                {n.label}
              </Link>
            );
          })}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Source code on GitHub"
            {...hover('github')}
            className={`${LINK} text-muted`}
          >
            <FiGithub className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
