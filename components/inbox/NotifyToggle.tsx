'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { FiBell, FiBellOff } from 'react-icons/fi';
import { trpc } from '@/utils/trpc';
import { fromB64 } from '@/lib/inbox-crypto';

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? '';

/** Keep the manage link on THIS device only, so a tap on the notification can open it. */
function saveUrl(url: string | null) {
  return new Promise<void>((resolve) => {
    const req = indexedDB.open('nk-push', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('kv');
    req.onerror = () => resolve();
    req.onsuccess = () => {
      const tx = req.result.transaction('kv', 'readwrite');
      const s = tx.objectStore('kv');
      if (url) s.put(url, 'manageUrl');
      else s.delete('manageUrl');
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    };
  });
}

const noopSubscribe = () => () => {};
const canPush = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

type Props = {
  id: string;
  authToken: string;
  /** Keep this reference stable (state or a constant), or the status re-checks every render. */
  serverEndpoints: string[];
  /** Private link to reopen on tap. Defaults to the current page. */
  manageUrl?: string;
};

export default function NotifyToggle({ id, authToken, serverEndpoints, manageUrl }: Props) {
  const sub = trpc.inbox.subscribePush.useMutation();
  const unsub = trpc.inbox.unsubscribePush.useMutation();
  const supported = useSyncExternalStore(noopSubscribe, canPush, () => false);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker
      .getRegistration('/sw.js')
      .then((r) => r?.pushManager.getSubscription())
      .then((s) => setOn(!!s && serverEndpoints.includes(s.endpoint)))
      .catch(() => {});
  }, [supported, serverEndpoints]);

  if (!PUBLIC_KEY) return null;
  if (!supported) {
    return (
      <p className="text-xs text-muted">
        This browser can’t show notifications. On iPhone, add the site to your Home Screen first.
      </p>
    );
  }

  async function enable() {
    setBusy(true);
    setMsg('');
    try {
      if ((await Notification.requestPermission()) !== 'granted') {
        setMsg('Notifications are blocked for this site in your browser settings.');
        return;
      }
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const s =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: fromB64(PUBLIC_KEY),
        }));
      const json = s.toJSON();
      const p256dh = json.keys?.p256dh;
      const auth = json.keys?.auth;
      if (!p256dh || !auth) throw new Error('no keys');
      await sub.mutateAsync({ id, authToken, endpoint: s.endpoint, p256dh, auth });
      await saveUrl(manageUrl ?? window.location.href);
      setOn(true);
    } catch {
      setMsg('Couldn’t turn on notifications. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMsg('');
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      const s = await reg?.pushManager.getSubscription();
      if (s) {
        await unsub.mutateAsync({ id, authToken, endpoint: s.endpoint });
        await s.unsubscribe();
      }
      await saveUrl(null);
      setOn(false);
    } catch {
      setMsg('Couldn’t turn off notifications. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border border-line p-4">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-medium">
            {on ? <FiBell className="text-brand" aria-hidden="true" /> : <FiBellOff aria-hidden="true" />}
            Notify me of new messages
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                on ? 'bg-brand/15 text-brand' : 'bg-surface-2 text-muted'
              }`}
            >
              {on ? 'On' : 'Off'}
            </span>
          </p>
          <p className="mt-1 text-xs text-muted">
            A ping with no content. Your browser’s push service learns that a message arrived, never what it says.
            {on ? ' Turning this off also removes the private link saved on this device.' : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={on ? disable : enable}
          disabled={busy}
          className="flex min-h-11 shrink-0 items-center rounded-lg border border-line px-3.5 text-sm font-medium hover:bg-surface-2 disabled:opacity-60"
        >
          {busy ? '…' : on ? 'Turn off' : 'Turn on'}
        </button>
      </div>
      {msg && <p role="alert" className="mt-2 text-xs text-danger">{msg}</p>}
    </div>
  );
}
