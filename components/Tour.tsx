'use client';

import { useCallback, useEffect } from 'react';
import { driver, type DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';
import { FiHelpCircle } from 'react-icons/fi';

// Remembered only in this browser. No cookie, never sent anywhere.
const SEEN_KEY = 'nk-tour-v1';

type Mode = 'send' | 'receive';

const STEPS: Record<Mode, DriveStep[]> = {
  send: [
    {
      element: '[data-tour="mode"]',
      popover: {
        title: 'Two tools',
        description:
          'Send shares a secret once. Receive makes an inbox that others can write to.',
      },
    },
    {
      element: '[data-tour="secret"]',
      popover: {
        title: 'Paste your secret',
        description:
          'It is encrypted here, in your browser, before anything is sent.',
      },
    },
    {
      element: '[data-tour="limits"]',
      popover: {
        title: 'Set when it disappears',
        description:
          'After a number of views or a length of time, whichever comes first.',
      },
    },
    {
      element: '[data-tour="server"]',
      popover: {
        title: 'See what we receive',
        description:
          'Open this to check the exact request. Your text and key are never in it.',
      },
    },
    {
      element: '[data-tour="create"]',
      popover: {
        title: 'Create the link',
        description:
          'Send it to one person. Don’t open it yourself, that uses a view.',
      },
    },
  ],
  receive: [
    {
      element: '[data-tour="mode"]',
      popover: {
        title: 'Two tools',
        description:
          'Receive makes an inbox. Switch to Send for a one-time link.',
      },
    },
    {
      element: '[data-tour="secret"]',
      popover: {
        title: 'Lock your inbox',
        description:
          'Choose a password or passkey. Only you can unlock what people send.',
      },
    },
    {
      element: '[data-tour="limits"]',
      popover: {
        title: 'Set the limits',
        description: 'How many messages it takes, and how long it stays open.',
      },
    },
    {
      element: '[data-tour="server"]',
      popover: {
        title: 'See what we receive',
        description:
          'Only your public key and a locked private key. Never your password.',
      },
    },
    {
      element: '[data-tour="create"]',
      popover: {
        title: 'Create the inbox',
        description:
          'You get two links: a send link to share, and a private link only you keep.',
      },
    },
  ],
};

/** Help button. Also starts the guided tour once, on a first visit. */
export default function TourButton({ mode }: { mode: Mode }) {
  const start = useCallback(() => {
    // Skip steps whose target isn't on screen, so the tour never stalls.
    const steps = STEPS[mode].filter(
      (s) => typeof s.element === 'string' && document.querySelector(s.element),
    );
    if (!steps.length) return;
    try {
      localStorage.setItem(SEEN_KEY, '1');
    } catch {
      /* storage blocked: the tour just shows again next time */
    }
    driver({
      steps,
      showProgress: true,
      animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      allowClose: true,
      overlayOpacity: 0.55,
      stagePadding: 8,
      stageRadius: 10,
      nextBtnText: 'Next',
      prevBtnText: 'Back',
      doneBtnText: 'Got it',
      progressText: '{{current}} of {{total}}',
    }).drive();
  }, [mode]);

  useEffect(() => {
    let seen = false;
    try {
      seen = !!localStorage.getItem(SEEN_KEY);
    } catch {
      /* treat as not seen */
    }
    if (seen) return;
    const t = setTimeout(start, 900);
    return () => clearTimeout(t);
  }, [start]);

  return (
    <button
      type="button"
      onClick={start}
      className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-fg"
    >
      <FiHelpCircle className="h-5 w-5" aria-hidden="true" />
      <span className="hidden sm:inline">Help</span>
      <span className="sr-only sm:hidden">Help</span>
    </button>
  );
}
