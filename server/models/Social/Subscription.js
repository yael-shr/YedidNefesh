import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const subscriptionSchema = new Schema({
  followerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  channelId: { type: Schema.Types.ObjectId, ref: 'Channel', required: true, index: true }
}, { timestamps: true });

subscriptionSchema.index({ followerId: 1, channelId: 1 }, { unique: true });

export default model('Subscription', subscriptionSchema);