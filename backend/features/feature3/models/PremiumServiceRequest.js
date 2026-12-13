import mongoose from 'mongoose';

/**
 * Module 4 — Premium Travel Service Request Schema
 * Collection: f3_premium_service_requests (in cse471_db)
 */
const premiumServiceRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    membership: { type: mongoose.Schema.Types.ObjectId, ref: 'F3PremiumMembership', required: true },
    membershipPlan: { type: String, required: true },
    serviceId: { type: String, required: true },
    serviceName: { type: String, required: true },
    preferredDate: { type: String, required: true },
    preferredTime: { type: String, required: true },
    location: { type: String, required: true, trim: true, maxlength: 160 },
    guests: { type: Number, min: 1, max: 30, default: 1 },
    notes: { type: String, default: '', trim: true, maxlength: 400 },
    requestRef: { type: String, required: true, unique: true },
    status: { type: String, enum: ['requested', 'confirmed', 'cancelled'], default: 'requested' }
  },
  { timestamps: true, collection: 'f3_premium_service_requests' }
);

const F3PremiumServiceRequest = mongoose.model('F3PremiumServiceRequest', premiumServiceRequestSchema);

export default F3PremiumServiceRequest;
