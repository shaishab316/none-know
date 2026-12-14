import { randomBytes } from 'node:crypto';
import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IMessage extends Document<string> {
  cipher: string;
  maxView: number;
  currentViewCount: number;
  ttl: Date;
  createdAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    // 128 random bits instead of a Mongo ObjectId. ObjectIds are partly
    // predictable (timestamp + counter), which would let an attacker guess
    // ids and burn other people's messages without ever having the key.
    _id: {
      type: String,
      default: () => randomBytes(16).toString('base64url'),
    },
    cipher: {
      type: String,
      required: [true, 'Cipher payload is required'],
    },
    maxView: {
      type: Number,
      required: true,
      min: [1, 'Max view count must be at least 1'],
    },
    currentViewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    ttl: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

// Index options are unchanged on purpose so existing deployments don't hit an
// index-options conflict.
MessageSchema.index(
  { ttl: 1 },
  {
    expireAfterSeconds: 0,
    partialFilterExpression: { ttl: { $exists: true } },
  },
);

const Message: Model<IMessage> =
  mongoose.models.Message || mongoose.model<IMessage>('Message', MessageSchema);

export default Message;
