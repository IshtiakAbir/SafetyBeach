import mongoose from 'mongoose';

/**
 * Module 4 — Premium Membership Schema
 * Collection: f3_premium_memberships (in cse471_db)
 *
 * One document per purchase (keeps full billing history).
 * A user's "current" membership = status 'active' AND endDate > now.
 */
const premiumMembershipSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: String, enum: ['explorer', 'voyager', 'elite', 'platinum'], required: true },
    planName: { type: String, required: true },
    status: {
      type: String,
      enum: ['active', 'expired', 'cancelled', 'upgraded'],
      default: 'active',
      index: true
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true, index: true },
    autoRenew: { type: Boolean, default: true },
    pricePaid: { type: Number, required: true },
    creditApplied: { type: Number, default: 0 },
    currency: { type: String, default: 'BDT' },
    payment: {
      method: { type: String, enum: ['card', 'bkash', 'nagad'], required: true },
      transactionId: { type: String, required: true },
      maskedAccount: { type: String, default: '' }, // never store full card/phone numbers
      paidAt: { type: Date, default: Date.now },
      gatewayMode: { type: String, enum: ['demo', 'sandbox', 'live'], default: 'demo' },
      paymentID: { type: String, default: '' }, // bKash paymentID (needed for refunds)
      trxID: { type: String, default: '' } // bKash transaction ID (needed for refunds)
    },
    refund: {
      status: { type: String, enum: ['none', 'refunded', 'failed'], default: 'none' },
      amount: { type: Number, default: 0 },
      refundTrxID: { type: String, default: '' },
      refundedAt: { type: Date, default: null },
      note: { type: String, default: '' }
    },
    preferences: {
      interests: { type: [String], default: [] },
      budget: { type: String, enum: ['budget', 'moderate', 'luxury'], default: 'moderate' },
      travelStyle: { type: String, enum: ['solo', 'couple', 'family', 'group'], default: 'couple' }
    },
    cancelledAt: { type: Date, default: null }
  },
  { timestamps: true, collection: 'f3_premium_memberships' }
);

premiumMembershipSchema.index({ user: 1, status: 1, endDate: -1 });

const F3PremiumMembership = mongoose.model('F3PremiumMembership', premiumMembershipSchema);

export default F3PremiumMembership;
