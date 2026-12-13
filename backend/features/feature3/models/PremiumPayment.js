import mongoose from 'mongoose';

/**
 * Module 4 — bKash checkout sessions
 * Collection: f3_premium_payments (in cse471_db)
 *
 * One document per payment attempt. The membership is only activated after bKash
 * confirms the money was deducted (executePayment → transactionStatus "Completed").
 */
const premiumPaymentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    plan: { type: String, enum: ['explorer', 'voyager', 'elite', 'platinum'], required: true },
    amount: { type: Number, required: true, min: 0 },
    creditApplied: { type: Number, default: 0 },
    action: { type: String, enum: ['purchased', 'renewed', 'upgraded'], required: true },
    invoiceNumber: { type: String, required: true, unique: true },
    gateway: { type: String, enum: ['bkash'], default: 'bkash' },
    gatewayMode: { type: String, enum: ['sandbox', 'live'], default: 'sandbox' },
    paymentID: { type: String, index: true, sparse: true },
    trxID: { type: String, default: '' },
    customerMsisdn: { type: String, default: '' },
    status: {
      type: String,
      enum: ['initiated', 'completed', 'failed', 'cancelled'],
      default: 'initiated',
      index: true
    },
    failureReason: { type: String, default: '' },
    preferences: {
      interests: { type: [String], default: [] },
      budget: { type: String, default: 'moderate' },
      travelStyle: { type: String, default: 'couple' }
    },
    autoRenew: { type: Boolean, default: true },
    membership: { type: mongoose.Schema.Types.ObjectId, ref: 'F3PremiumMembership', default: null },
    completedAt: { type: Date, default: null }
  },
  { timestamps: true, collection: 'f3_premium_payments' }
);

const F3PremiumPayment = mongoose.model('F3PremiumPayment', premiumPaymentSchema);

export default F3PremiumPayment;
