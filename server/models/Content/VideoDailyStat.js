import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const videoDailyStatSchema = new Schema(
  {
    date: { type: String, required: true, index: true }, // 'YYYY-MM-DD'
    videoId: {
      type: Schema.Types.ObjectId,
      ref: 'Video',
      required: true,
      index: true,
    },
    channelId: {
      type: Schema.Types.ObjectId,
      ref: 'Channel',
      default: null,
      index: true,
    },
    views: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

videoDailyStatSchema.index({ date: 1, videoId: 1 }, { unique: true });

export default model('VideoDailyStat', videoDailyStatSchema);