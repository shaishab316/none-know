import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { router, publicProcedure, limited } from '@/server/trpc';
import { MessageIdSchema } from '@/shared/dto/message.dto';
import { connectDB } from '@/lib/db';
import Message from '@/models/Message';
import Handoff from '@/models/Handoff';

/** How long a QR is valid. The UI rotates every 30s; 15s is grace for scanning. */
export const HANDOFF_TTL_MS = 45_000;

export const handoffRouter = router({
  /**
   * Creates a fresh handoff for a message and invalidates every earlier one,
   * so only the QR currently on screen works. Requires a live message id,
   * which only the creator of the message knows.
   */
  create: publicProcedure
    .use(limited('handoff.create', 60, 600))
    .input(
      z.object({
        messageId: MessageIdSchema,
        cipher: z
          .string()
          .min(38)
          .max(2_000)
          .regex(/^[A-Za-z0-9_-]+$/),
      }),
    )
    .mutation(async ({ input }) => {
      await connectDB();
      const now = new Date();

      const live = await Message.exists({
        _id: input.messageId,
        ttl: { $gt: now },
        $expr: { $lt: ['$currentViewCount', '$maxView'] },
      });
      if (!live) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Message not available',
        });
      }

      await Handoff.deleteMany({ messageId: input.messageId });
      const expiresAt = new Date(now.getTime() + HANDOFF_TTL_MS);
      const handoff = await Handoff.create({
        messageId: input.messageId,
        cipher: input.cipher,
        ttl: expiresAt,
      });

      return { id: handoff._id, expiresAt };
    }),

  /** Single use: the envelope is deleted the moment it is claimed. */
  claim: publicProcedure
    .use(limited('handoff.claim', 30, 600))
    .input(z.object({ id: MessageIdSchema }))
    .mutation(async ({ input }) => {
      await connectDB();
      const handoff = await Handoff.findOneAndDelete({
        _id: input.id,
        ttl: { $gt: new Date() },
      });
      if (!handoff) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'QR code expired',
        });
      }
      return { cipher: handoff.cipher };
    }),
});
