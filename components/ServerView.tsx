'use client';

import { useId, useState, useSyncExternalStore } from 'react';
import { FiCheck, FiEye, FiEyeOff, FiChevronDown } from 'react-icons/fi';
import {
  getLog,
  getServerLog,
  subscribeToLog,
  type LoggedRequest,
} from '@/lib/request-log';

export type Preview = {
  path: string;
  fields: { name: string; value: string; note?: string }[];
};

function Fields({ fields }: { fields: Preview['fields'] }) {
  return (
    <dl className="space-y-2 font-mono text-[12.5px] leading-relaxed">
      {fields.map((f) => (
        <div key={f.name} className="break-all">
          <dt className="inline text-muted">{f.name}: </dt>
          <dd className="inline">{f.value}</dd>
          {f.note && (
            <span className="block font-sans text-xs text-muted">{f.note}</span>
          )}
        </div>
      ))}
    </dl>
  );
}

/**
 * "What the server sees". Before you send, it shows the request your inputs
 * will produce. After you send, it shows the real requests this page made.
 * It lists what never leaves your device, too.
 */
export default function ServerView({
  preview,
  stays,
}: {
  /** The request about to be made, built from the current inputs. */
  preview: Preview;
  /** Things that stay on this device. */
  stays: string[];
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const log = useSyncExternalStore(subscribeToLog, getLog, getServerLog);
  const last: LoggedRequest | undefined = log.find((e) =>
    e.path.startsWith(preview.path.split('.')[0] + '.'),
  );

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
        <span className="flex-1">See what the server receives</span>
        <FiChevronDown
          className={`h-4 w-4 text-muted transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div id={id} hidden={!open} className="space-y-5 border-t border-line p-4">
        <div>
          <p className="mb-3 flex items-center gap-2 font-medium">
            <FiCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            {last?.status === 'sending' || last?.status === 'ok'
              ? 'Sent just now'
              : 'Will be sent'}{' '}
            <code className="font-mono text-xs text-muted">
              {(last ?? preview).path}
            </code>
          </p>
          <div className="rounded-lg bg-bg p-3.5">
            <Fields fields={(last ?? preview).fields} />
          </div>
        </div>

        <div>
          <p className="mb-3 flex items-center gap-2 font-medium">
            <FiEyeOff className="h-4 w-4 text-brand" aria-hidden="true" />
            Never leaves this device
          </p>
          <ul className="space-y-1.5 text-muted">
            {stays.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-muted">
          Like any website, we can see your IP address. We keep only a keyed
          hash of it for rate limits, deleted within the hour. Check all of this
          yourself in your browser’s Network tab.
        </p>
      </div>
    </div>
  );
}
