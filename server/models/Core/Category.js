import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const categorySchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, default: '' },
  iconName: { type: String, default: 'default-icon' },
  isActive: { type: Boolean, default: true, index: true }
}, { timestamps: true });

export default model('Category', categorySchema);
