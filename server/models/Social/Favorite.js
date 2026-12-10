import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const favoriteSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  videoId: { type: Schema.Types.ObjectId, ref: 'Video', required: true }
}, { timestamps: true });

favoriteSchema.index({ userId: 1, videoId: 1 }, { unique: true });

export default model('Favorite', favoriteSchema);
