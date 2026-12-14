import { createHash, timingSafeEqual } from 'node:crypto';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { router, publicProcedure, limited } from '@/server/trpc';
import {
  AuthTokenSchema,
  CreateInboxSchema,
  InboxIdSchema,
  SubmissionIdSchema,
  SubmitSchema,
} from '@/shared/dto/inbox.dto';
import { connectDB } from '@/lib/db';
import { verifyCaptcha } from '@/lib/captcha';
import Inbox from '@/models/Inbox';

/**
 * Secure inbox router (asymmetric, zero-knowledge).
 *
 * The server holds: a public key, a private key that is already wrapped by a
 * key only the owner can derive, and ciphertext. It can never read a message.
 */

const sha256hex = (v: string) => createHash('sha256').update(v).digest('hex');

/** Raw (not yet validated) input, so clamp it before using it in a key. */
const byInbox = (i: unknown) =>
  String((i as { id?: unknown } | null)?.id ?? '').slice(0, 22);

const notFound = () =>
  new TRPCError({ code: 'NOT_FOUND', message: 'Inbox not available' });

async function requireOwner(id: string, authToken: string) {
  await connectDB();
  const inbox = await Inbox.findOne({ _id: id, ttl: { $gt: new Date() } });
  if (!inbox) throw notFound();
  const a = Buffer.from(sha256hex(authToken));
  const b = Buffer.from(inbox.authHash);
  // Same error for "wrong token" and "no such inbox".
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw notFound();
  return inbox;
}

export const inboxRouter = router({
  create: publicProcedure
    .use(limited('inbox.create', 10, 3600))
    .input(CreateInboxSchema)
    .mutation(async ({ input }) => {
      if (input.method === 'passkey' && !input.credentialId) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Missing credential' });
      }
      if (!(await verifyCaptcha(input.captchaToken))) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid CAPTCHA token. Bot request blocked.',
        });
      }
      await connectDB();
      const ttl = new Date(Date.now() + input.expiresInMinutes * 60_000);
      const inbox = await Inbox.create({
        publicKey: input.publicKey,
        wrappedPrivateKey: input.wrappedPrivateKey,
        method: input.method,
        salt: input.salt,
        iterations: input.iterations,
        credentialId: input.credentialId,
        authHash: sha256hex(input.authToken),
        maxMessages: input.maxMessages,
        ttl,
      });
      return { id: inbox._id, expiresAt: ttl };
    }),

  /** Public: what a sender needs. Reveals nothing about contents or owner. */
  info: publicProcedure
    .use(limited('inbox.info', 120, 600))
    .input(z.object({ id: InboxIdSchema }))
    .query(async ({ input }) => {
      await connectDB();
      const inbox = await Inbox.findOne(
        { _id: input.id, ttl: { $gt: new Date() } },
        { publicKey: 1, ttl: 1, maxMessages: 1, submissions: { $slice: 0 } },
      );
      if (!inbox) throw notFound();
      return { publicKey: inbox.publicKey, expiresAt: inbox.ttl };
    }),

  submit: publicProcedure
    .use(limited('inbox.submit.all', 30, 3600))
    .use(limited('inbox.submit', 5, 3600, byInbox))
    .input(SubmitSchema)
    .mutation(async ({ input }) => {
    if (!(await verifyCaptcha(input.captchaToken))) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid CAPTCHA token. Bot request blocked.',
      });
    }
    await connectDB();
    // Atomic: the inbox can never exceed its message limit.
    const updated = await Inbox.updateOne(
      {
        _id: input.id,
        ttl: { $gt: new Date() },
        $expr: { $lt: [{ $size: '$submissions' }, '$maxMessages'] },
      },
      {
        $push: {
          submissions: {
            ephemeralPublicKey: input.ephemeralPublicKey,
            cipher: input.cipher,
            createdAt: new Date(),
          },
        },
      },
    );
    if (updated.modifiedCount !== 1) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'This inbox is full, expired or does not exist',
      });
    }
    return { ok: true as const };
  }),

  /** Owner only. Returns wrapped key + ciphertexts; unlocking happens locally. */
  open: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(z.object({ id: InboxIdSchema, authToken: AuthTokenSchema }))
    .mutation(async ({ input }) => {
      const inbox = await requireOwner(input.id, input.authToken);
      return {
        method: inbox.method,
        salt: inbox.salt,
        iterations: inbox.iterations,
        credentialId: inbox.credentialId ?? null,
        wrappedPrivateKey: inbox.wrappedPrivateKey,
        publicKey: inbox.publicKey,
        expiresAt: inbox.ttl,
        maxMessages: inbox.maxMessages,
        submissions: inbox.submissions.map((s) => ({
          id: s._id.toString(),
          ephemeralPublicKey: s.ephemeralPublicKey,
          cipher: s.cipher,
          createdAt: s.createdAt,
        })),
      };
    }),

  deleteSubmission: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(
      z.object({
        id: InboxIdSchema,
        authToken: AuthTokenSchema,
        submissionId: SubmissionIdSchema,
      }),
    )
    .mutation(async ({ input }) => {
      await requireOwner(input.id, input.authToken);
      await Inbox.updateOne(
        { _id: input.id },
        { $pull: { submissions: { _id: input.submissionId } } },
      );
      return { ok: true as const };
    }),

  destroy: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(z.object({ id: InboxIdSchema, authToken: AuthTokenSchema }))
    .mutation(async ({ input }) => {
      await requireOwner(input.id, input.authToken);
      await Inbox.deleteOne({ _id: input.id });
      return { ok: true as const };
    }),
});
