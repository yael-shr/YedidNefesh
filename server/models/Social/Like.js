import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const likeSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  targetType: { type: String, enum: ['video', 'comment'], required: true },
  targetId: { type: Schema.Types.ObjectId, required: true }
}, { timestamps: true });

likeSchema.index({ userId: 1, targetType: 1, targetId: 1 }, { unique: true });

export default model('Like', likeSchema);