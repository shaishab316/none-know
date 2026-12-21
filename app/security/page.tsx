import type { Metadata } from 'next';
import type { IconType } from 'react-icons';
import {
  FiActivity,
  FiAlertTriangle,
  FiBarChart2,
  FiClock,
  FiDatabase,
  FiEyeOff,
  FiGithub,
  FiHash,
  FiInbox,
  FiLifeBuoy,
  FiKey,
  FiLock,
  FiMousePointer,
  FiShield,
  FiSmartphone,
  FiTrash2,
  FiType,
  FiUserX,
  FiUsers,
  FiCpu,
  FiMaximize,
  FiBell,
} from 'react-icons/fi';
import { REPO_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Security & privacy: what NoneKnow stores and what it can’t protect',
  description:
    'Exactly what NoneKnow stores, what it never sees, how analytics is kept private, and the honest limits of a zero-knowledge, self-destructing message service.',
  alternates: { canonical: '/security' },
};

type Item = [IconType, string];

function Group({
  id,
  icon: Icon,
  title,
  items,
  note,
  tone = 'brand',
}: {
  id?: string;
  icon: IconType;
  title: string;
  items: Item[];
  note?: string;
  tone?: 'brand' | 'danger';
}) {
  return (
    <section id={id} className="scroll-mt-24 py-6">
      <h2 className="flex items-center gap-3 text-lg font-semibold tracking-tight">
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg ${
            tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-brand-soft text-brand'
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        {title}
      </h2>
      <ul className="mt-6 space-y-4">
        {items.map(([I, text]) => (
          <li key={text} className="flex items-start gap-4">
            <I className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
            <span className="leading-relaxed">{text}</span>
          </li>
        ))}
      </ul>
      {note && <p className="mt-6 text-sm text-muted">{note}</p>}
    </section>
  );
}

export default function SecurityPage() {
  return (
    <main className="mx-auto max-w-2xl px-5 pb-6 pt-4 sm:px-8 lg:pt-8">
      <h1 className="rise text-balance text-4xl font-semibold leading-tight tracking-tight">
        Security and privacy
      </h1>

      <div className="mt-8 divide-y divide-line">
        <Group
          icon={FiDatabase}
          title="What we store"
          items={[
            [FiLock, 'Ciphertext we can’t decrypt'],
            [FiHash, 'A random ID, the view limit and the expiry'],
            [FiClock, 'Rate-limit counters from a keyed IP hash, gone within an hour'],
            [FiInbox, 'For inbox messages, the sender’s IP, sealed so only the inbox owner can read it'],
          ]}
          note="Everything is deleted at the limit, or after 5 years at most."
        />
        <Group
          icon={FiEyeOff}
          title="What we never see"
          items={[
            [FiType, 'Your message'],
            [FiKey, 'The key. It stays after the # in the link'],
            [FiUserX, 'Who you are. No accounts, no cookies'],
          ]}
          note="Your browser keeps one flag: that you saw the welcome tour. If you send to an inbox and give a name, it is remembered on your device for next time."
        />
        <Group
          icon={FiShield}
          title="How it’s protected"
          items={[
            [FiLock, 'AES-256-GCM, a fresh key for every message'],
            [FiHash, 'Unguessable 128-bit IDs'],
            [FiTrash2, 'Atomic view counting. One view means one view'],
            [FiMousePointer, 'Opening needs a click, so link previews can’t burn it'],
            [FiSmartphone, 'QR codes work once and expire in under a minute'],
            [FiCpu, 'Strict CSP, no framing, no caching of message pages'],
          ]}
        />
        <Group
          icon={FiActivity}
          title="Abuse limits"
          items={[
            [FiUsers, 'Human check before anything is created or sent'],
            [FiActivity, 'Per-client rate limits on every endpoint'],
            [FiMaximize, '100 KB per message, checked in your browser and on the server'],
            [FiInbox, 'Inboxes hold a fixed number of messages'],
          ]}
        />
        <Group
          id="inbox"
          icon={FiInbox}
          title="Secure inbox"
          items={[
            [FiKey, 'Public-key encryption: ECDH P-256 and AES-256-GCM'],
            [FiLock, 'Your private key is stored only in locked form'],
            [FiShield, 'Two factors unlock it: your private link, plus a password or passkey'],
            [FiHash, 'Senders check your key’s fingerprint before sending'],
            [FiUsers, 'You see each sender’s IP address and, if they give one, their name. Both are encrypted to your key'],
            [FiLifeBuoy, 'Optional 24-word recovery phrase: its own locked copy, which we can’t read'],
            [FiClock, 'Auto-locks after 5 minutes'],
          ]}
          note="No recovery phrase? Lose the private link or the password or passkey, and the messages are gone for everyone. Anyone with the 24 words can open the inbox, so keep them offline."
        />
        <Group
          icon={FiAlertTriangle}
          tone="danger"
          title="Limits"
          items={[
            [FiUsers, 'Anyone with the full link can read the message'],
            [FiGithub, 'You trust the code served to you. It’s open source and self-hostable'],
            [FiCpu, 'Malware on a device can see what you type'],
            [FiType, 'A recipient can copy a message once it’s open'],
          ]}
        />
        <Group
          icon={FiBell}
          title="Notifications (optional)"
          items={[
            [FiBell, 'If you turn them on, we store your browser’s push address to say “new message”. The ping has no content'],
          ]}
        />
        <Group
          icon={FiBarChart2}
          title="Analytics"
          items={[
            [FiBarChart2, 'Cookieless page counts. The script loads site-wide but is told to report nothing from message, inbox or QR pages'],
          ]}
        />
      </div>

      <p className="mt-6 flex items-center gap-3 py-6">
        <FiGithub className="h-5 w-5 text-muted" aria-hidden="true" />
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-brand hover:underline"
        >
          Read the source (MIT)
        </a>
      </p>
    </main>
  );
}
