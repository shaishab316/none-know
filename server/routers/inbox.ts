import { createECDH, createHash, hkdfSync, timingSafeEqual } from 'node:crypto';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { router, publicProcedure, limited } from '@/server/trpc';
import {
  AuthTokenSchema,
  ClaimDeleteSchema,
  CreateInboxSchema,
  DeleteChallengeSchema,
  DeleteTokenSchema,
  InboxIdSchema,
  MessagesPageSchema,
  PushSubSchema,
  PushUnsubSchema,
  RecoverSchema,
  SetRecoverySchema,
  SubmissionIdSchema,
  SubmitSchema,
} from '@/shared/dto/inbox.dto';
import { connectDB } from '@/lib/db';
import { verifyCaptcha } from '@/lib/captcha';
import Inbox from '@/models/Inbox';
import InboxMessage from '@/models/InboxMessage';
import { isAllowedEndpoint, notify, pushEnabled } from '@/lib/push';
import { sealToInbox } from '@/lib/inbox-server-crypto';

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

/** Must match the client's deleteClaimProof(). */
const CLAIM_INFO = 'noneknow-inbox-delete-claim-v1';

const notFound = () =>
  new TRPCError({ code: 'NOT_FOUND', message: 'Inbox not available' });

function sameHash(token: string, stored?: string | null) {
  if (!stored) return false;
  const a = Buffer.from(sha256hex(token));
  const b = Buffer.from(stored);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The owner proves themselves with the manage-link token or the recovery-phrase token. */
async function requireOwner(id: string, authToken: string) {
  await connectDB();
  const inbox = await Inbox.findOne({ _id: id, ttl: { $gt: new Date() } });
  if (!inbox) throw notFound();
  // Same error for "wrong token" and "no such inbox".
  if (!sameHash(authToken, inbox.authHash) && !sameHash(authToken, inbox.recoveryHash)) {
    throw notFound();
  }
  return inbox;
}

/**
 * Deleting needs more than the manage link: the caller must prove they can unlock
 * the private key (password/passkey or recovery phrase) by presenting the delete token.
 */
async function requireDeleter(id: string, deleteToken: string) {
  await connectDB();
  const inbox = await Inbox.findOne({ _id: id, ttl: { $gt: new Date() } });
  if (!inbox) throw notFound();
  if (!inbox.deleteHash) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Lock and unlock this inbox again to turn on deleting.',
    });
  }
  if (!sameHash(deleteToken, inbox.deleteHash)) throw notFound();
  return inbox;
}

/**
 * A message page is at most PAGE × ~135 KB (≈2.7 MB), under the host's response cap.
 * Owners load more as they scroll.
 */
const PAGE = 20;

type Sealed = { ephemeralPublicKey?: string; cipher?: string } | null | undefined;
const sealed = (s: Sealed) =>
  s?.cipher && s.ephemeralPublicKey
    ? { ephemeralPublicKey: s.ephemeralPublicKey, cipher: s.cipher }
    : null;

/**
 * Inboxes made before messages had their own collection kept them inside the inbox
 * document. Copy them out (keeping their ids), then empty the array and add them
 * to the count in one step, so a second caller racing this one changes nothing.
 */
async function moveLegacyMessages(id: string) {
  const old = await Inbox.findOne(
    { _id: id, 'submissions.0': { $exists: true } },
    { submissions: 1, ttl: 1 },
  );
  if (!old) return;
  try {
    await InboxMessage.insertMany(
      old.submissions.map((s) => ({
        _id: s._id,
        inbox: id,
        ephemeralPublicKey: s.ephemeralPublicKey,
        cipher: s.cipher,
        ...(sealed(s.sender) ? { sender: sealed(s.sender) } : {}),
        createdAt: s.createdAt,
        ttl: old.ttl,
      })),
      { ordered: false },
    );
  } catch (e) {
    // Already copied by a parallel call: fine. Anything else: keep the old array.
    const errs = (e as { writeErrors?: { code?: number }[] }).writeErrors;
    if (!errs?.every((w) => w.code === 11000)) throw e;
  }
  await Inbox.updateOne({ _id: id, 'submissions.0': { $exists: true } }, [
    {
      $set: {
        count: { $add: [{ $ifNull: ['$count', 0] }, { $size: '$submissions' }] },
        submissions: [],
      },
    },
  ], { updatePipeline: true });
}

/** Messages held, counting any not yet moved out of an old inbox. */
const held = (inbox: { count?: number; submissions: unknown[] }) =>
  (inbox.count ?? 0) + inbox.submissions.length;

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
        deleteHash: sha256hex(input.deleteToken),
        ...(input.recoveryAuthToken && input.recoveryWrapped
          ? {
              recoveryHash: sha256hex(input.recoveryAuthToken),
              recoveryWrapped: input.recoveryWrapped,
            }
          : {}),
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
    .mutation(async ({ input, ctx }) => {
    if (!(await verifyCaptcha(input.captchaToken))) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid CAPTCHA token. Bot request blocked.',
      });
    }
    await connectDB();
    await moveLegacyMessages(input.id);
    // Atomic: reserve a slot first, so the inbox can never exceed its message limit.
    const box = await Inbox.findOneAndUpdate(
      {
        _id: input.id,
        ttl: { $gt: new Date() },
        $expr: { $lt: [{ $ifNull: ['$count', 0] }, '$maxMessages'] },
      },
      { $inc: { count: 1 } },
      { projection: { publicKey: 1, push: 1, ttl: 1 } },
    );
    if (!box) {
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'This inbox is full, expired or does not exist',
      });
    }
    try {
      // Shown to the owner only: sealed to the inbox key, never stored in the clear.
      const sender = ctx.ip ? sealToInbox(ctx.ip, box.publicKey, input.id) : undefined;
      await InboxMessage.create({
        inbox: input.id,
        ephemeralPublicKey: input.ephemeralPublicKey,
        cipher: input.cipher,
        ...(sender ? { sender } : {}),
        ttl: box.ttl,
      });
    } catch (e) {
      await Inbox.updateOne({ _id: input.id }, { $inc: { count: -1 } });
      throw e;
    }
    // Best effort: a failed notification must never fail the send.
    if (pushEnabled) {
      try {
        const dead = await notify(box.push);
        if (dead.length) {
          await Inbox.updateOne({ _id: input.id }, { $pull: { push: { endpoint: { $in: dead } } } });
        }
      } catch {
        /* ignore */
      }
    }
    return { ok: true as const };
  }),

  /** Owner only. Returns the wrapped key and the message count; unlocking happens locally. */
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
        hasRecovery: !!inbox.recoveryHash,
        deletable: !!inbox.deleteHash,
        pushAvailable: pushEnabled,
        pushEndpoints: inbox.push.map((p) => p.endpoint),
        publicKey: inbox.publicKey,
        expiresAt: inbox.ttl,
        maxMessages: inbox.maxMessages,
        count: held(inbox),
      };
    }),

  /**
   * Owner only, once. Adds a recovery phrase to an inbox that has none. It can't
   * be replaced this way: whoever holds only the manage link must not be able to
   * swap in a phrase of their own.
   */
  setRecovery: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(SetRecoverySchema)
    .mutation(async ({ input }) => {
      const inbox = await requireOwner(input.id, input.authToken);
      if (inbox.recoveryHash) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'This inbox already has a recovery phrase.',
        });
      }
      await Inbox.updateOne(
        { _id: input.id, recoveryHash: { $exists: false } },
        {
          $set: {
            recoveryHash: sha256hex(input.recoveryAuthToken),
            recoveryWrapped: input.recoveryWrapped,
          },
        },
      );
      return { ok: true as const };
    }),

  /** Owner only. Registers this browser for a content-free "new message" ping. */
  subscribePush: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(PushSubSchema)
    .mutation(async ({ input }) => {
      if (!pushEnabled || !isAllowedEndpoint(input.endpoint)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Notifications aren’t available here.' });
      }
      const inbox = await requireOwner(input.id, input.authToken);
      const rest = inbox.push.filter((p) => p.endpoint !== input.endpoint).slice(-2);
      inbox.push = [...rest, { endpoint: input.endpoint, p256dh: input.p256dh, auth: input.auth }];
      await inbox.save();
      return { ok: true as const };
    }),

  unsubscribePush: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(PushUnsubSchema)
    .mutation(async ({ input }) => {
      await requireOwner(input.id, input.authToken);
      await Inbox.updateOne({ _id: input.id }, { $pull: { push: { endpoint: input.endpoint } } });
      return { ok: true as const };
    }),

  /**
   * Owner only (manage-link or recovery token). One page of ciphertexts, newest
   * first. Decryption happens locally.
   */
  messages: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(MessagesPageSchema)
    .mutation(async ({ input }) => {
      await requireOwner(input.id, input.authToken);
      await moveLegacyMessages(input.id);
      const rows = await InboxMessage.find(
        { inbox: input.id, ...(input.before ? { _id: { $lt: input.before } } : {}) },
        { ephemeralPublicKey: 1, cipher: 1, sender: 1, createdAt: 1 },
      )
        .sort({ _id: -1 })
        .limit(PAGE + 1)
        .lean();
      const page = rows.slice(0, PAGE);
      return {
        items: page.map((s) => ({
          id: s._id.toString(),
          ephemeralPublicKey: s.ephemeralPublicKey,
          cipher: s.cipher,
          sender: sealed(s.sender),
          createdAt: s.createdAt,
        })),
        next: rows.length > PAGE ? page[page.length - 1]._id.toString() : null,
      };
    }),

  /**
   * Public, but needs a 256-bit token that only the phrase can produce. Same
   * shape as `open`, plus the inbox id and the phrase-wrapped key. Messages come
   * from `messages`, with the recovery token as the auth token.
   */
  recover: publicProcedure
    .use(limited('inbox.recover', 20, 600))
    .input(RecoverSchema)
    .mutation(async ({ input }) => {
      await connectDB();
      const inbox = await Inbox.findOne({
        recoveryHash: sha256hex(input.recoveryAuthToken),
        ttl: { $gt: new Date() },
      });
      if (!inbox || !inbox.recoveryWrapped) throw notFound();
      return {
        id: inbox._id,
        recoveryWrapped: inbox.recoveryWrapped,
        deletable: !!inbox.deleteHash,
        publicKey: inbox.publicKey,
        expiresAt: inbox.ttl,
        maxMessages: inbox.maxMessages,
        count: held(inbox),
      };
    }),

  /**
   * For inboxes created before delete tokens existed. The server picks a fresh ECDH
   * key; only the holder of the inbox's private key can compute the shared secret,
   * so answering proves the caller unlocked it (not just that they have the link).
   */
  deleteChallenge: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(DeleteChallengeSchema)
    .mutation(async ({ input }) => {
      const inbox = await requireOwner(input.id, input.authToken);
      if (inbox.deleteHash) return { ephemeralPublicKey: null };
      const ecdh = createECDH('prime256v1');
      const ephRaw = ecdh.generateKeys();
      const shared = ecdh.computeSecret(Buffer.from(inbox.publicKey, 'base64url'));
      const proof = Buffer.from(
        hkdfSync('sha256', shared, ephRaw, `${CLAIM_INFO}:${input.id}`, 32),
      ).toString('base64url');
      await Inbox.updateOne(
        { _id: input.id, deleteHash: { $exists: false } },
        { $set: { deleteClaim: { hash: sha256hex(proof), exp: new Date(Date.now() + 5 * 60_000) } } },
      );
      return { ephemeralPublicKey: ephRaw.toString('base64url') };
    }),

  /** Answers the challenge and stores the delete token. Once only; the claim is single-use. */
  claimDelete: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(ClaimDeleteSchema)
    .mutation(async ({ input }) => {
      await requireOwner(input.id, input.authToken);
      const res = await Inbox.updateOne(
        {
          _id: input.id,
          deleteHash: { $exists: false },
          'deleteClaim.hash': sha256hex(input.proof),
          'deleteClaim.exp': { $gt: new Date() },
        },
        { $set: { deleteHash: sha256hex(input.deleteToken) }, $unset: { deleteClaim: 1 } },
      );
      if (res.modifiedCount !== 1) {
        // Burn the claim so a wrong answer can't be retried against it.
        await Inbox.updateOne({ _id: input.id }, { $unset: { deleteClaim: 1 } });
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Couldn’t confirm this inbox’s key.' });
      }
      return { ok: true as const };
    }),

  deleteSubmission: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(
      z.object({
        id: InboxIdSchema,
        deleteToken: DeleteTokenSchema,
        submissionId: SubmissionIdSchema,
      }),
    )
    .mutation(async ({ input }) => {
      await requireDeleter(input.id, input.deleteToken);
      const res = await InboxMessage.deleteOne({ _id: input.submissionId, inbox: input.id });
      // Frees the slot, as before.
      if (res.deletedCount === 1) {
        await Inbox.updateOne({ _id: input.id }, { $inc: { count: -1 } });
      }
      return { ok: true as const };
    }),

  destroy: publicProcedure
    .use(limited('inbox.owner', 60, 600))
    .input(z.object({ id: InboxIdSchema, deleteToken: DeleteTokenSchema }))
    .mutation(async ({ input }) => {
      await requireDeleter(input.id, input.deleteToken);
      await Inbox.deleteOne({ _id: input.id });
      await InboxMessage.deleteMany({ inbox: input.id });
      return { ok: true as const };
    }),
});
