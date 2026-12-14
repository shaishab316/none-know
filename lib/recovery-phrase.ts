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

/** Split on anything that isn't a letter, so pasted lists, commas and numbering all work. */
export function splitWords(text: string): string[] {
  return text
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
