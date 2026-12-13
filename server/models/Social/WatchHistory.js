import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const watchHistorySchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true },
  stoppedAtSec: { type: Number, default: 0, min: 0 },
  watchedAt: { type: Date, default: Date.now }
}, { timestamps: true });

watchHistorySchema.index({ userId: 1, videoId: 1 }, { unique: true });
watchHistorySchema.index({ userId: 1, watchedAt: -1 });

export default model('WatchHistory', watchHistorySchema);