import mongoose from 'mongoose';
import { TARGET_TYPES, TARGET_CATEGORIES } from './Review.js';

/**
 * Rating Summary — Feature 2 / Module 4
 * Collection: f2_rating_summaries (in cse471_db)
 *
 * Cached aggregate per target (recomputed with an aggregation pipeline every
 * time a review is created/edited/deleted/hidden). Lets lists and "top rated"
 * queries read one small document instead of scanning all reviews.
 */
const summarySchema = new mongoose.Schema(
  {
    targetType: { type: String, enum: TARGET_TYPES, required: true },
    target: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
    targetName: String,
    targetCategory: { type: String, enum: TARGET_CATEGORIES },

    count: { type: Number, default: 0 },
    average: { type: Number, default: 0 }, // 1 decimal
    weighted: { type: Number, default: 0 }, // Bayesian score used for ranking
    distribution: {
      1: { type: Number, default: 0 },
      2: { type: Number, default: 0 },
      3: { type: Number, default: 0 },
      4: { type: Number, default: 0 },
      5: { type: Number, default: 0 }
    },
    aspects: {
      cleanliness: Number,
      safety: Number,
      value: Number,
      service: Number
    },
    lastReviewAt: Date
  },
  { timestamps: true, collection: 'f2_rating_summaries' }
);

summarySchema.index({ targetCategory: 1, weighted: -1 });

export default mongoose.model('F2RatingSummary', summarySchema);
