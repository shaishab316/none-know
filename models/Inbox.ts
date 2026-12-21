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
  /**
   * Short-lived challenge for inboxes made before delete tokens existed: hash of the
   * answer only the private key can compute, and when it stops being valid.
   */
  deleteClaim?: { hash: string; exp: Date };
  recoveryWrapped?: string;
  /** Browser push subscriptions (max 3). Used only to say "you have a message". */
  push: { endpoint: string; p256dh: string; auth: string }[];
  maxMessages: number;
  /** Messages currently held (in the InboxMessage collection). Missing on old inboxes = 0. */
  count?: number;
  /** Old inboxes kept messages here; they are moved to InboxMessage on first use. */
  submissions: {
    _id: mongoose.Types.ObjectId;
    ephemeralPublicKey: string;
    cipher: string;
    /** Sender's IP, encrypted by the server to the inbox public key. */
    sender?: { ephemeralPublicKey: string; cipher: string };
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
    deleteClaim: {
      type: new Schema({ hash: String, exp: Date }, { _id: false }),
      default: undefined,
    },
    recoveryWrapped: { type: String },
    push: {
      type: [
        new Schema(
          {
            endpoint: { type: String, required: true },
            p256dh: { type: String, required: true },
            auth: { type: String, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    maxMessages: { type: Number, required: true, min: 1 },
    count: { type: Number, default: 0 },
    submissions: {
      type: [
        new Schema(
          {
            ephemeralPublicKey: { type: String, required: true },
            cipher: { type: String, required: true },
            sender: {
              type: new Schema(
                { ephemeralPublicKey: String, cipher: String },
                { _id: false },
              ),
              default: undefined,
            },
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
