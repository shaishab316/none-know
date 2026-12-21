import mongoose, { Schema, Model } from 'mongoose';

/**
 * One encrypted message in a secure inbox. Kept in its own collection (not inside
 * the inbox document) so an inbox can hold thousands without hitting MongoDB's
 * 16 MB document limit, and so the owner can page through them.
 */
export interface IInboxMessage {
  _id: mongoose.Types.ObjectId;
  inbox: string;
  ephemeralPublicKey: string;
  cipher: string;
  /** Sender's IP, encrypted by the server to the inbox public key. */
  sender?: { ephemeralPublicKey: string; cipher: string };
  createdAt: Date;
  /** Same as the inbox's expiry, so messages go with it. */
  ttl: Date;
}

const InboxMessageSchema = new Schema<IInboxMessage>({
  inbox: { type: String, required: true },
  ephemeralPublicKey: { type: String, required: true },
  cipher: { type: String, required: true },
  sender: {
    type: new Schema({ ephemeralPublicKey: String, cipher: String }, { _id: false }),
    default: undefined,
  },
  createdAt: { type: Date, default: () => new Date() },
  ttl: { type: Date, required: true },
});

InboxMessageSchema.index({ inbox: 1, _id: -1 });
InboxMessageSchema.index({ ttl: 1 }, { expireAfterSeconds: 0 });

const InboxMessage: Model<IInboxMessage> =
  mongoose.models.InboxMessage ||
  mongoose.model<IInboxMessage>('InboxMessage', InboxMessageSchema);

export default InboxMessage;
