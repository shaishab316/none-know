/**
 * Browser-only crypto for Secure Inbox.
 *
 *  - Owner (X): ECDH P-256 keypair. The private key is wrapped (AES-256-GCM)
 *    with a key derived from TWO factors: the secret in the private manage
 *    link, and either a password (PBKDF2) or a passkey (WebAuthn PRF).
 *  - Sender (Y): ECIES — ephemeral ECDH → HKDF → AES-256-GCM, bound to the
 *    inbox id. Only the owner's private key can open it.
 *
 * Nothing here ever sends a password, private key or plaintext to a server.
 */
import { bytesToBase64Url, base64UrlToBytes } from './crypto-client';

type Bytes = Uint8Array<ArrayBuffer>;

const enc = new TextEncoder();
const EC = { name: 'ECDH', namedCurve: 'P-256' } as const;
export const PBKDF2_ITERATIONS = 600_000;

export const toB64 = bytesToBase64Url;
export const fromB64 = base64UrlToBytes;

export function randomBytes(n: number): Bytes {
  return crypto.getRandomValues(new Uint8Array(n));
}

async function hkdfBits(ikm: Bytes, salt: Bytes, info: string): Promise<Bytes> {
  const base = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode(info) },
    base,
    256,
  );
  return new Uint8Array(bits);
}

async function hkdfAesKey(
  ikm: Bytes,
  salt: Bytes,
  info: string,
  usages: KeyUsage[],
): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: enc.encode(info) },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    usages,
  );
}

async function aesEncrypt(key: CryptoKey, data: Bytes, aad: string): Promise<Bytes> {
  const iv = randomBytes(12);
  const ct = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: enc.encode(aad) },
      key,
      data,
    ),
  );
  const out = new Uint8Array(iv.length + ct.length);
  out.set(iv, 0);
  out.set(ct, iv.length);
  return out;
}

async function aesDecrypt(key: CryptoKey, payload: Bytes, aad: string): Promise<Bytes> {
  const iv = payload.slice(0, 12);
  const ct = payload.slice(12);
  return new Uint8Array(
    await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: enc.encode(aad) },
      key,
      ct,
    ),
  );
}

/* ------------------------------ fingerprints ------------------------------ */

export async function fingerprint(publicKeyB64: string) {
  const hash = new Uint8Array(
    await crypto.subtle.digest('SHA-256', fromB64(publicKeyB64)),
  );
  const hex = Array.from(hash.slice(0, 10), (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .match(/.{4}/g)!
    .join(' ');
  // `full` is pinned in the send link; `short` is for humans to compare.
  return { full: toB64(hash), short: hex.toUpperCase() };
}

/* ---------------------------- owner: key material --------------------------- */

export async function createOwnerKeys() {
  const pair = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const publicKey = toB64(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)));
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  return { publicKey, pkcs8, ownerToken: randomBytes(32) };
}

/** What the server gets to authenticate the owner. One-way from the owner token. */
export async function deriveAuthToken(ownerToken: Bytes): Promise<string> {
  return toB64(await hkdfBits(ownerToken, new Uint8Array(0), 'noneknow-inbox-auth-v1'));
}

export async function passwordFactor(
  password: string,
  salt: Bytes,
  iterations: number,
): Promise<Bytes> {
  const base = await crypto.subtle.importKey(
    'raw',
    enc.encode(password.normalize('NFKC')),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  return new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
      base,
      256,
    ),
  );
}

const wrapKeyFor = (factor: Bytes, ownerToken: Bytes, usages: KeyUsage[]) =>
  hkdfAesKey(factor, ownerToken, 'noneknow-inbox-wrap-v1', usages);

export async function wrapPrivateKey(pkcs8: Bytes, factor: Bytes, ownerToken: Bytes) {
  const key = await wrapKeyFor(factor, ownerToken, ['encrypt']);
  return toB64(await aesEncrypt(key, pkcs8, 'noneknow-inbox-wrap-v1'));
}

/** Raw key bytes. Only for re-wrapping (adding a recovery phrase); keep them short-lived. */
export async function unwrapPkcs8(
  wrapped: string,
  factor: Bytes,
  ownerToken: Bytes,
): Promise<Bytes> {
  const key = await wrapKeyFor(factor, ownerToken, ['decrypt']);
  return aesDecrypt(key, fromB64(wrapped), 'noneknow-inbox-wrap-v1');
}

export const importPrivate = (pkcs8: Bytes) =>
  crypto.subtle.importKey('pkcs8', pkcs8, EC, false, ['deriveBits']);

/** Throws if the password/passkey or the manage link is wrong. */
export async function unwrapPrivateKey(
  wrapped: string,
  factor: Bytes,
  ownerToken: Bytes,
): Promise<CryptoKey> {
  return importPrivate(await unwrapPkcs8(wrapped, factor, ownerToken));
}

/**
 * Proof of being able to unlock the inbox. Derived from the private key itself, so
 * it needs the password/passkey (or the recovery phrase), not just the manage link.
 * Deleting messages or the inbox requires it.
 */
export async function deriveDeleteToken(pkcs8: Bytes): Promise<string> {
  return toB64(await hkdfBits(pkcs8, new Uint8Array(0), 'noneknow-inbox-delete-v1'));
}

/**
 * Answer to the server's delete-claim challenge (older inboxes only): the ECDH
 * secret between the inbox key and the server's one-off key, bound to the inbox id.
 */
export async function deleteClaimProof(
  privateKey: CryptoKey,
  ephemeralPublicKey: string,
  inboxId: string,
): Promise<string> {
  const ephRaw = fromB64(ephemeralPublicKey);
  const eph = await crypto.subtle.importKey('raw', ephRaw, EC, false, []);
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: eph }, privateKey, 256),
  );
  return toB64(await hkdfBits(shared, ephRaw, `noneknow-inbox-delete-claim-v1:${inboxId}`));
}

/* ------------------------------ recovery phrase ----------------------------- */
/*
 * A 24-word phrase = 256 random bits. From those bits we derive two unrelated
 * values with HKDF: a key that wraps a second copy of the private key, and a
 * token the server can check (it stores only a hash of it). The server never
 * sees the words, and the token tells it nothing about the wrap key.
 */

export const newRecoveryEntropy = () => randomBytes(32);

export async function recoveryAuthToken(entropy: Bytes): Promise<string> {
  return toB64(await hkdfBits(entropy, new Uint8Array(0), 'noneknow-recovery-auth-v1'));
}

const recoveryKey = (entropy: Bytes, usages: KeyUsage[]) =>
  hkdfAesKey(entropy, new Uint8Array(0), 'noneknow-recovery-wrap-v1', usages);

export async function wrapForRecovery(pkcs8: Bytes, entropy: Bytes) {
  const key = await recoveryKey(entropy, ['encrypt']);
  return toB64(await aesEncrypt(key, pkcs8, 'noneknow-recovery-wrap-v1'));
}

export async function unwrapPkcs8WithRecovery(wrapped: string, entropy: Bytes): Promise<Bytes> {
  const key = await recoveryKey(entropy, ['decrypt']);
  return aesDecrypt(key, fromB64(wrapped), 'noneknow-recovery-wrap-v1');
}

/** Everything the server needs to store for a new phrase. */
export async function buildRecovery(pkcs8: Bytes) {
  const entropy = newRecoveryEntropy();
  return {
    entropy,
    recoveryAuthToken: await recoveryAuthToken(entropy),
    recoveryWrapped: await wrapForRecovery(pkcs8, entropy),
  };
}

/* ------------------------- sender → owner (ECIES) --------------------------- */

const MSG_INFO = 'noneknow-inbox-msg-v1';
/** Must match SENDER_INFO in lib/inbox-server-crypto.ts. */
const SENDER_INFO = 'noneknow-inbox-sender-v1';

async function messageKey(
  sharedBits: Bytes,
  ephemeralRaw: Bytes,
  inboxId: string,
  usage: KeyUsage,
  info = MSG_INFO,
) {
  return hkdfAesKey(sharedBits, ephemeralRaw, `${info}:${inboxId}`, [usage]);
}

export async function encryptToInbox(plaintext: string, publicKeyB64: string, inboxId: string) {
  const recipient = await crypto.subtle.importKey('raw', fromB64(publicKeyB64), EC, false, []);
  const eph = await crypto.subtle.generateKey(EC, false, ['deriveBits']);
  const ephRaw = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: recipient }, eph.privateKey, 256),
  );
  const key = await messageKey(shared, ephRaw, inboxId, 'encrypt');
  const cipher = await aesEncrypt(key, enc.encode(plaintext), inboxId);
  return { ephemeralPublicKey: toB64(ephRaw), cipher: toB64(cipher) };
}

export async function decryptFromInbox(
  privateKey: CryptoKey,
  ephemeralPublicKey: string,
  cipher: string,
  inboxId: string,
  info = MSG_INFO,
): Promise<string> {
  const ephRaw = fromB64(ephemeralPublicKey);
  const eph = await crypto.subtle.importKey('raw', ephRaw, EC, false, []);
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: eph }, privateKey, 256),
  );
  const key = await messageKey(shared, ephRaw, inboxId, 'decrypt', info);
  return new TextDecoder().decode(await aesDecrypt(key, fromB64(cipher), inboxId));
}

/** The sender's IP, which the server sealed to the inbox key. */
export const decryptSender = (
  privateKey: CryptoKey,
  sealed: { ephemeralPublicKey: string; cipher: string },
  inboxId: string,
) => decryptFromInbox(privateKey, sealed.ephemeralPublicKey, sealed.cipher, inboxId, SENDER_INFO);

/*
 * An optional sender name travels inside the encrypted message, so the server never
 * sees it: FRAME + name + NUL + text. A message without a name is plain text, which
 * is also what every message sent before names existed looks like.
 */
const FRAME = '\u0000nk-name\u0000';

export const cleanName = (name: string, max: number) =>
  name.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);

export function packMessage(text: string, name: string): string {
  return name ? `${FRAME}${name}\u0000${text}` : text;
}

export function unpackMessage(plain: string): { name: string | null; text: string } {
  if (!plain.startsWith(FRAME)) return { name: null, text: plain };
  const rest = plain.slice(FRAME.length);
  const cut = rest.indexOf('\u0000');
  if (cut < 0) return { name: null, text: plain };
  return { name: rest.slice(0, cut) || null, text: rest.slice(cut + 1) };
}

type SealedNote = { ephemeralPublicKey: string; cipher: string };

/** Decrypts one page of messages from the server, keeping its order. */
export function openMessages(
  privateKey: CryptoKey,
  items: {
    id: string;
    ephemeralPublicKey: string;
    cipher: string;
    sender: SealedNote | null;
    createdAt: Date | string;
  }[],
  inboxId: string,
) {
  return Promise.all(
    items.map(async (s) => {
      let text: string | null = null;
      let name: string | null = null;
      try {
        ({ text, name } = unpackMessage(
          await decryptFromInbox(privateKey, s.ephemeralPublicKey, s.cipher, inboxId),
        ));
      } catch {
        /* tampered or foreign ciphertext: shown as unreadable */
      }
      const ip = s.sender
        ? await decryptSender(privateKey, s.sender, inboxId).catch(() => null)
        : null;
      return { id: s.id, text, name, ip, at: String(s.createdAt) };
    }),
  );
}

/* -------------------------------- strength --------------------------------- */

/** Rough entropy estimate in bits (charset size × length). Good enough for a meter. */
export function estimateBits(pw: string): number {
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^A-Za-z0-9]/.test(pw)) pool += 32;
  if (!pool) return 0;
  // Penalise repeated characters so "aaaaaaaaaaaa" doesn't score well.
  const unique = new Set(pw).size;
  return Math.log2(pool) * Math.min(pw.length, unique * 2);
}

export function generatePassword(length = 18): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const out: string[] = [];
  const limit = 256 - (256 % alphabet.length); // avoid modulo bias
  while (out.length < length) {
    for (const b of randomBytes(length * 2)) {
      if (b < limit && out.length < length) out.push(alphabet[b % alphabet.length]);
    }
  }
  return out.join('');
}
