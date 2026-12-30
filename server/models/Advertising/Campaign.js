import mongoose from 'mongoose';
const campaignSchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
creative: {
  title: { type: String, required: true },
  description: { type: String, default: '' },
  youtubeUrl: { type: String, default: '' },
  targetUrl: { type: String, required: true }
 },
  targetCategories: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Category' }],
  budgetTotal: { type: Number, required: true, min: 0 },
  costPerImpression: { type: Number, default: 0.05 },
  costPerClick: { type: Number, default: 1.50 },
  spent: { type: Number, default: 0, min: 0 },
  impressionsCount: { type: Number, default: 0, min: 0 },
  clicksCount: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ['draft', 'pending', 'approved', 'rejected', 'active', 'paused', 'ended'], default: 'pending', index: true },
  rejectionReason: { type: String, default: null },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  frequencyCapPerUserPerDay: {
  type: Number,
  default: 3,
  min: 1,
  max: 5,
}

}, { timestamps: true });
export default mongoose.model('Campaign', campaignSchema);