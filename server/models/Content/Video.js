import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const videoSchema = new Schema(
  {
    channelId: { type: Schema.Types.ObjectId, ref: 'Channel', required: true, index: true },
    title: { type: String, required: true, minlength: 3, maxlength: 100, trim: true },
    description: { type: String, maxlength: 2000, default: '' },
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    tags: [{ type: String, maxlength: 30, trim: true }],
    youtubeUrl: { type: String, required: true, trim: true },
    youtubeVideoId: {
      type: String,
      required: true,
      unique: true,
      match: /^[a-zA-Z0-9_-]{11}$/,
      index: true,
    },
    thumbnailUrl: { type: String, required: true },
    
    // 💡 שדה סוג התוכן (שורטס / הרצאה / שיתוף)
    contentType: {
      type: String,
      enum: ['lecture', 'short', 'community_story'],
      default: 'lecture',
      index: true,
    },
    
    durationSec: { type: Number, default: 0, min: 0 },
    isEmbeddable: { type: Boolean, default: true },
    lastEmbedCheckAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['draft', 'published', 'hidden', 'blocked_embed'],
      default: 'published',
      index: true,
    },
    viewsCount: { type: Number, default: 0, min: 0 },
    likesCount: { type: Number, default: 0, min: 0 },
    commentsCount: { type: Number, default: 0, min: 0 },
    popularityScore: { type: Number, default: 0, index: -1 },
    deletedAt: { type: Date, default: null, index: true },
  },
  { timestamps: true }
);

videoSchema.index({ title: 'text', description: 'text', tags: 'text' });
videoSchema.index({ categoryId: 1, createdAt: -1 });
videoSchema.index({ popularityScore: -1, createdAt: -1 });

export default model('Video', videoSchema);