import { randomBytes } from 'node:crypto';
import mongoose, { Schema, Document, Model } from 'mongoose';

/**
 * A short-lived, single-use envelope used by the rotating QR code. `cipher`
 * is the real share link encrypted in the sender's browser with a throwaway
 * key that only appears in the QR's #fragment, so the server can't read it.
 */
export interface IHandoff extends Document<string> {
  messageId: string;
  cipher: string;
  ttl: Date;
}

const HandoffSchema = new Schema<IHandoff>({
  _id: {
    type: String,
    default: () => randomBytes(16).toString('base64url'),
  },
  messageId: { type: String, required: true, index: true },
  cipher: { type: String, required: true },
  ttl: { type: Date, required: true },
});

HandoffSchema.index({ ttl: 1 }, { expireAfterSeconds: 0 });

const Handoff: Model<IHandoff> =
  mongoose.models.Handoff || mongoose.model<IHandoff>('Handoff', HandoffSchema);

export default Handoff;
