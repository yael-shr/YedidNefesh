import mongoose from 'mongoose';
const profileSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  companyName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  businessIdNumber: { type: String, required: true, trim: true },
  contactEmail: { type: String, required: true, lowercase: true, trim: true },
  balance: { type: Number, default: 0, min: 0 },
  isApproved: { type: Boolean, default: true }
}, { timestamps: true });
export default mongoose.model('BusinessProfile', profileSchema);