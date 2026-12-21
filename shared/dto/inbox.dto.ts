import { z } from 'zod';
import { MAX_EXPIRY_MINUTES } from './message.dto';

const b64u = (min: number, max: number) =>
  z
    .string()
    .min(min)
    .max(max)
    .regex(/^[A-Za-z0-9_-]+$/, 'Must be base64url');

export const InboxIdSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);
export const AuthTokenSchema = b64u(43, 43); // 32 bytes
export const DeleteTokenSchema = b64u(43, 43); // 32 bytes
export const SubmissionIdSchema = z.string().regex(/^[a-f0-9]{24}$/);

/** Raw uncompressed P-256 point: 65 bytes → 87 base64url chars. */
export const PublicKeySchema = b64u(87, 87);

export const MAX_INBOX_MESSAGES = 10_000;
/**
 * Messages per page in the owner view. A page is at most this × ~135 KB, which
 * must stay under the host's ~4.5 MB response cap.
 */
export const INBOX_PAGE_SIZE = 20;
export const MIN_PASSWORD_LENGTH = 12;

/** Wrapped copy of the private key under a 24-word phrase, plus the token that proves the phrase. */
const recoveryFields = {
  recoveryAuthToken: AuthTokenSchema,
  recoveryWrapped: b64u(100, 600),
};

export const SetRecoverySchema = z.object({
  id: InboxIdSchema,
  authToken: AuthTokenSchema,
  ...recoveryFields,
});

export const RecoverSchema = z.object({ recoveryAuthToken: AuthTokenSchema });

export const CreateInboxSchema = z.object({
  publicKey: PublicKeySchema,
  // pkcs8 private key wrapped with AES-GCM (iv || ciphertext || tag)
  wrappedPrivateKey: b64u(100, 600),
  method: z.enum(['password', 'passkey']),
  // PBKDF2 salt (password) or WebAuthn PRF salt (passkey)
  salt: b64u(22, 86),
  iterations: z.number().int().min(100_000).max(5_000_000),
  credentialId: b64u(1, 1400).optional(),
  authToken: AuthTokenSchema,
  deleteToken: DeleteTokenSchema,
  expiresInMinutes: z.number().int().min(60).max(MAX_EXPIRY_MINUTES),
  maxMessages: z.number().int().min(1).max(MAX_INBOX_MESSAGES),
  captchaToken: z.string().min(1).max(4096),
  recoveryAuthToken: AuthTokenSchema.optional(),
  recoveryWrapped: recoveryFields.recoveryWrapped.optional(),
}).refine((v) => !!v.recoveryAuthToken === !!v.recoveryWrapped, {
  message: 'Recovery needs both fields',
});

export const SubmitSchema = z.object({
  id: InboxIdSchema,
  ephemeralPublicKey: PublicKeySchema,
  cipher: b64u(38, 140_000),
  captchaToken: z.string().min(1).max(4096),
});

/** Upgrade path for inboxes created before delete tokens: prove the private key, then enroll. */
export const DeleteChallengeSchema = z.object({ id: InboxIdSchema, authToken: AuthTokenSchema });
export const ClaimDeleteSchema = z.object({
  id: InboxIdSchema,
  authToken: AuthTokenSchema,
  proof: b64u(43, 43),
  deleteToken: DeleteTokenSchema,
});

/** Owner only. Newest first; page 0 is the newest INBOX_PAGE_SIZE messages. */
export const MessagesPageSchema = z.object({
  id: InboxIdSchema,
  authToken: AuthTokenSchema,
  page: z.number().int().min(0).max(Math.ceil(MAX_INBOX_MESSAGES / INBOX_PAGE_SIZE)).optional(),
});

export const PushSubSchema = z.object({
  id: InboxIdSchema,
  authToken: AuthTokenSchema,
  endpoint: z.string().url().max(2048),
  p256dh: b64u(80, 100),
  auth: b64u(20, 30),
});

export const PushUnsubSchema = z.object({
  id: InboxIdSchema,
  authToken: AuthTokenSchema,
  endpoint: z.string().url().max(2048),
});
