import { z } from 'zod';

export const MAX_EXPIRY_MINUTES = 60 * 24 * 365 * 5; // 5 years — always bounded
export const MAX_VIEWS = 100;

/** Random 128-bit id, base64url (22 chars). Unguessable by design. */
export const MessageIdSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);

/**
 * The client encrypts before calling this endpoint, so the server only ever
 * sees `cipher`. It never receives the plaintext or the decryption key.
 *
 * Expiry is relative (minutes) so the server clock — not the client's —
 * decides when a message dies. Every message has a view limit and an expiry.
 */
export const CreateMessageSchema = z.object({
  // iv (12 bytes) + GCM tag (16 bytes) is the smallest possible payload
  cipher: z
    .string()
    .min(38)
    .max(140_000)
    .regex(/^[A-Za-z0-9_-]+$/, 'Cipher must be base64url'),
  maxView: z.number().int().min(1).max(MAX_VIEWS).default(1),
  expiresInMinutes: z
    .number()
    .int()
    .min(1)
    .max(MAX_EXPIRY_MINUTES)
    .default(60 * 24),
  captchaToken: z.string().min(1).max(4096),
});
