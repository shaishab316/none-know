import { createCipheriv, createECDH, hkdfSync, randomBytes } from 'node:crypto';

/** Must match SENDER_INFO in lib/inbox-crypto.ts. */
const SENDER_INFO = 'noneknow-inbox-sender-v1';

/**
 * Encrypts a short note (the sender's IP) to the inbox public key, the same way a
 * sender encrypts a message (ECIES: ECDH P-256 → HKDF → AES-256-GCM), but under its
 * own HKDF label. Only the owner's private key can open it; the database never
 * holds it in the clear.
 */
export function sealToInbox(text: string, publicKeyB64: string, inboxId: string) {
  const ecdh = createECDH('prime256v1');
  const ephRaw = ecdh.generateKeys();
  const shared = ecdh.computeSecret(Buffer.from(publicKeyB64, 'base64url'));
  const key = Buffer.from(hkdfSync('sha256', shared, ephRaw, `${SENDER_INFO}:${inboxId}`, 32));
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from(inboxId));
  const ct = Buffer.concat([c.update(text, 'utf8'), c.final(), c.getAuthTag()]);
  return {
    ephemeralPublicKey: ephRaw.toString('base64url'),
    cipher: Buffer.concat([iv, ct]).toString('base64url'),
  };
}
