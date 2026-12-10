import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const campaignSchema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  creative: {
    title: { type: String, required: true },
    youtubeUrl: { type: String, default: '' },
    targetUrl: { type: String, required: true }
  },
  targetCategories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
  budgetTotal: { type: Number, required: true, min: 0 },
  costPerImpression: { type: Number, default: 0.05 }, // תשלום עבור חשיפה (₪0.05)
  costPerClick: { type: Number, default: 1.50 }, // תשלום עבור הקלקה (₪1.50)
  spent: { type: Number, default: 0, min: 0 },
  impressionsCount: { type: Number, default: 0, min: 0 },
  clicksCount: { type: Number, default: 0, min: 0 },
  status: {
    type: String,
    enum: ['draft', 'pending', 'approved', 'rejected', 'active', 'paused', 'ended'],
    default: 'pending',
    index: true
  },
  rejectionReason: { type: String, default: null },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true }
}, { timestamps: true });

export default model('Campaign', campaignSchema);