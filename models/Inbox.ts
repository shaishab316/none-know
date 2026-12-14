import { randomBytes } from 'node:crypto';
import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IInbox extends Document<string> {
  publicKey: string;
  wrappedPrivateKey: string;
  method: 'password' | 'passkey';
  salt: string;
  iterations: number;
  credentialId?: string;
  /** SHA-256 (hex) of the owner's auth token. The token itself is never stored. */
  authHash: string;
  /** SHA-256 (hex) of the recovery token, and the private key wrapped by the phrase. */
  recoveryHash?: string;
  /** SHA-256 (hex) of the delete token, which can only be derived by unlocking the key. */
  deleteHash?: string;
  recoveryWrapped?: string;
  maxMessages: number;
  submissions: {
    _id: mongoose.Types.ObjectId;
    ephemeralPublicKey: string;
    cipher: string;
    createdAt: Date;
  }[];
  ttl: Date;
}

const InboxSchema = new Schema<IInbox>(
  {
    _id: { type: String, default: () => randomBytes(16).toString('base64url') },
    publicKey: { type: String, required: true },
    wrappedPrivateKey: { type: String, required: true },
    method: { type: String, enum: ['password', 'passkey'], required: true },
    salt: { type: String, required: true },
    iterations: { type: Number, required: true },
    credentialId: { type: String },
    authHash: { type: String, required: true },
    recoveryHash: { type: String },
    deleteHash: { type: String },
    recoveryWrapped: { type: String },
    maxMessages: { type: Number, required: true, min: 1 },
    submissions: {
      type: [
        new Schema(
          {
            ephemeralPublicKey: { type: String, required: true },
            cipher: { type: String, required: true },
            createdAt: { type: Date, default: () => new Date() },
          },
          { _id: true },
        ),
      ],
      default: [],
    },
    ttl: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

InboxSchema.index({ ttl: 1 }, { expireAfterSeconds: 0 });
InboxSchema.index({ recoveryHash: 1 }, { sparse: true });

const Inbox: Model<IInbox> =
  mongoose.models.Inbox || mongoose.model<IInbox>('Inbox', InboxSchema);

export default Inbox;
