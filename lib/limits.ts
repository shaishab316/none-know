/**
 * Size limits shared by the browser and the server, measured in UTF-8 bytes
 * (not characters) so emoji and non-Latin text can never slip past a check
 * and then fail on the server.
 *
 * 100 KB of plaintext becomes ~134k base64url chars after AES-GCM, which fits
 * under the 200k / 140k cipher caps in the DTOs.
 */
export const MAX_MESSAGE_BYTES = 100_000;

/**
 * Inbox messages: at most 10,000 characters (UTF-16 units, what a textarea counts).
 * The server can only see ciphertext, so it caps that instead: 10,000 units is at
 * most 30,000 UTF-8 bytes, plus the sender name and framing, plus IV and tag.
 */
export const MAX_INBOX_CHARS = 10_000;
export const MAX_SENDER_NAME = 40;

export const byteLength = (text: string) => new TextEncoder().encode(text).length;

export function formatBytes(n: number) {
  return n < 1000 ? `${n} B` : `${(n / 1000).toFixed(n < 10_000 ? 1 : 0)} KB`;
}
