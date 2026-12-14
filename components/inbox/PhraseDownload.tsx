'use client';

import { useState } from 'react';
import { FiCheck, FiDownload } from 'react-icons/fi';
import { PHRASE_FILE_NAME, phraseFileText } from '@/lib/recovery-phrase';

/**
 * The phrase is never put on screen: it goes straight into a .txt file on the
 * user's device. (No server involved; the file is built in the browser.)
 * `label` is the public key fingerprint, written into the file so several
 * files can be told apart.
 */
export function usePhraseDownload(words: string[], label?: string) {
  const [saved, setSaved] = useState(false);

  function download() {
    const url = URL.createObjectURL(
      new Blob([phraseFileText(words, label)], { type: 'text/plain;charset=utf-8' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = PHRASE_FILE_NAME;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setSaved(true);
  }

  return { download, saved };
}

/** Compact button, for use inside a row. */
export function DownloadButton({ words, label }: { words: string[]; label?: string }) {
  const { download, saved } = usePhraseDownload(words, label);
  return (
    <button
      type="button"
      onClick={download}
      className="flex min-h-11 min-w-[5.75rem] shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-fg hover:bg-brand-hover"
    >
      {saved ? <FiCheck aria-hidden="true" /> : <FiDownload aria-hidden="true" />}
      <span aria-live="polite">{saved ? 'Saved' : 'Download'}</span>
    </button>
  );
}

/** Full-width button with a one-line reminder, for the owner page. */
export default function PhraseDownload({ words, label }: { words: string[]; label?: string }) {
  const { download, saved } = usePhraseDownload(words, label);
  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={download}
        className="flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-brand text-base font-semibold text-brand-fg hover:bg-brand-hover"
      >
        {saved ? <FiCheck aria-hidden="true" /> : <FiDownload aria-hidden="true" />}
        {saved ? 'Saved. Download again' : 'Download recovery file (.txt)'}
      </button>
      <p className="text-sm text-muted">
        Save it now, it can’t be shown again. Keep it offline.
      </p>
    </div>
  );
}
