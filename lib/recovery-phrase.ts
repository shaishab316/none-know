/**
 * 24-word recovery phrase (BIP39 English list, the same words wallets use).
 * The wordlist is loaded on demand so it never weighs down the first page.
 */

async function bip39() {
  const [lib, { wordlist }] = await Promise.all([
    import('@scure/bip39'),
    import('@scure/bip39/wordlists/english.js'),
  ]);
  return { ...lib, wordlist };
}

export const PHRASE_WORDS = 24;

/** 32 random bytes → 24 words. */
export async function entropyToPhrase(entropy: Uint8Array): Promise<string[]> {
  const { entropyToMnemonic, wordlist } = await bip39();
  return entropyToMnemonic(entropy, wordlist).split(' ');
}

/** Lines starting with # are comments (the saved file has a few). */
const stripComments = (text: string) =>
  text
    .split(/\r?\n/)
    .filter((l) => !l.trimStart().startsWith('#'))
    .join('\n');

/** Split on anything that isn't a letter, so pasted lists, commas, numbering and the saved file all work. */
export function splitWords(text: string): string[] {
  return stripComments(text)
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(Boolean);
}

/** Back to the 32 bytes, or null if a word is unknown, the count is off or the checksum fails. */
export async function phraseToEntropy(text: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const words = splitWords(text);
  if (words.length !== PHRASE_WORDS) return null;
  const { mnemonicToEntropy, wordlist } = await bip39();
  try {
    return mnemonicToEntropy(words.join(' '), wordlist);
  } catch {
    return null;
  }
}

export const PHRASE_FILE_NAME = 'noneknow-recovery-phrase.txt';

/** The .txt the user keeps. `label` (the public key fingerprint) tells inboxes apart. */
export function phraseFileText(words: string[], label?: string): string {
  return [
    '# NoneKnow recovery phrase',
    ...(label ? [`# Inbox key fingerprint: ${label}`] : []),
    '# Keep this file offline. Anyone with these words can open your inbox.',
    '# Restore at /inbox/recover, in this order:',
    ...words.map((w, i) => `${i + 1}. ${w}`),
    '',
  ].join('\n');
}
