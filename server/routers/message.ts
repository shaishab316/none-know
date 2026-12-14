import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { router, publicProcedure, limited } from '@/server/trpc';
import { CreateMessageSchema, MessageIdSchema } from '@/shared/dto/message.dto';
import { connectDB } from '@/lib/db';
import Message from '@/models/Message';
import { verifyCaptcha } from '@/lib/captcha';

/**
 * Zero-knowledge message router.
 *
 * Clients encrypt in the browser and hand over cipher text only. The server
 * never sees the plaintext or the decryption key, so it can store and burn
 * messages without ever being able to read them.
 */
export const messageRouter = router({
  create: publicProcedure
    .use(limited('msg.create', 20, 3600))
    .input(CreateMessageSchema)
    .mutation(async ({ input }) => {
      const isValid = await verifyCaptcha(input.captchaToken);
      if (!isValid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Invalid CAPTCHA token. Bot request blocked.',
        });
      }

      await connectDB();

      const message = await Message.create({
        cipher: input.cipher,
        maxView: input.maxView,
        ttl: new Date(Date.now() + input.expiresInMinutes * 60_000),
      });

      return {
        id: message._id,
        maxView: message.maxView,
        ttl: message.ttl,
      };
    }),

  /**
   * Read-only details for the "open" screen. Changes nothing, so previews and
   * prefetchers can call it safely, and never returns the ciphertext. The id
   * is a 128-bit secret, so only link holders can ask.
   */
  peek: publicProcedure
    .use(limited('msg.peek', 120, 600))
    .input(z.object({ id: MessageIdSchema }))
    .query(async ({ input }) => {
      await connectDB();
      const [m] = await Message.aggregate<{
        maxView: number;
        currentViewCount: number;
        ttl: Date;
        createdAt: Date;
        len: number;
      }>([
        {
          $match: {
            _id: input.id,
            ttl: { $gt: new Date() },
            $expr: { $lt: ['$currentViewCount', '$maxView'] },
          },
        },
        {
          $project: {
            maxView: 1,
            currentViewCount: 1,
            ttl: 1,
            createdAt: 1,
            len: { $strLenCP: '$cipher' },
          },
        },
      ]);
      if (!m) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Message not available' });
      }
      return {
        viewsLeft: m.maxView - m.currentViewCount,
        expiresAt: m.ttl,
        createdAt: m.createdAt,
        // base64url length -> bytes, minus the 12-byte IV and 16-byte tag
        bytes: Math.max(0, Math.round((m.len * 3) / 4) - 28),
      };
    }),

  /**
   * Fetches the cipher text and counts the view. This is a *mutation* (POST)
   * on purpose: it changes state, so link previews, prefetchers and caches
   * must never be able to trigger it.
   */
  reveal: publicProcedure
    .use(limited('msg.reveal', 60, 600))
    .input(z.object({ id: MessageIdSchema }))
    .mutation(async ({ input }) => {
      await connectDB();
      const now = new Date();

      // One atomic step: check expiry + view limit and count the view. Two
      // simultaneous readers can never both get the last view.
      const message = await Message.findOneAndUpdate(
        {
          _id: input.id,
          ttl: { $gt: now },
          $expr: { $lt: ['$currentViewCount', '$maxView'] },
        },
        { $inc: { currentViewCount: 1 } },
        { returnDocument: 'after' },
      );

      if (!message) {
        // Same answer for "never existed", "expired" and "already read".
        await Message.deleteOne({ _id: input.id, ttl: { $lte: now } });
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Message not available',
        });
      }

      const viewsRemaining = Math.max(
        0,
        message.maxView - message.currentViewCount,
      );
      if (viewsRemaining === 0) {
        await Message.deleteOne({ _id: input.id });
      }

      return {
        cipher: message.cipher,
        viewsRemaining,
        ttl: message.ttl,
      };
    }),
});
