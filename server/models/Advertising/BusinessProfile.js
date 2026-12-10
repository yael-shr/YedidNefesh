import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const businessProfileSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  companyName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  businessIdNumber: { type: String, required: true, trim: true }, // ח.פ. / ע.מ.
  contactEmail: { type: String, required: true, lowercase: true, trim: true },
  balance: { type: Number, default: 0, min: 0 }, // יתרת תשלום טעונה לקמפיינים
  isApproved: { type: Boolean, default: true }
}, { timestamps: true });

export default model('BusinessProfile', businessProfileSchema);