import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const reactionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetType: { type: String, enum: ['video', 'comment'], required: true },
    targetId: { type: Schema.Types.ObjectId, required: true },
    type: { type: String, enum: ['like', 'dislike'], required: true },
  },
  { timestamps: true }
);

reactionSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });

export default model('Reaction', reactionSchema);