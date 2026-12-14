import mongoose, { Schema, Model } from 'mongoose';

/** One counter per (bucket, hashed client, time window). Expires by itself. */
export interface IRateLimit {
  _id: string;
  n: number;
  expireAt: Date;
}

const RateLimitSchema = new Schema<IRateLimit>({
  _id: { type: String },
  n: { type: Number, required: true, default: 0 },
  expireAt: { type: Date, required: true },
});

RateLimitSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

const RateLimit: Model<IRateLimit> =
  mongoose.models.RateLimit ||
  mongoose.model<IRateLimit>('RateLimit', RateLimitSchema);

export default RateLimit;
