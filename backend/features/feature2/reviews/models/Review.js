import mongoose from 'mongoose';

/**
 * Review Model — Feature 2 / Module 4 (Rating & Review System)
 * Collection: f2_reviews (in cse471_db)
 *
 * A traveller's rating + review of a reviewable "target":
 *   targetType 'Location' → shared `locations` collection (Beach, Hotel, Restaurant, Tourist Attraction)
 *   targetType 'Service'  → f2_tourism_services (tour operators, boat services, surf schools … "other tourism services")
 *
 * One review per user per target (unique index). Users can edit/delete their own.
 */

export const TARGET_TYPES = ['Location', 'Service'];
export const TARGET_CATEGORIES = ['Beach', 'Hotel', 'Restaurant', 'Tourist Attraction', 'Tourism Service'];
export const TRAVELLER_TYPES = ['SOLO', 'COUPLE', 'FAMILY', 'FRIENDS', 'BUSINESS'];
export const ASPECTS = ['cleanliness', 'safety', 'value', 'service'];
export const REVIEW_STATUSES = ['PUBLISHED', 'HIDDEN'];
export const AUTO_HIDE_REPORTS = 3;

const ratingField = { type: Number, min: 1, max: 5 };

const reportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reason: { type: String, trim: true, maxlength: 200 },
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: { type: String, required: true },

    targetType: { type: String, enum: TARGET_TYPES, required: true },
    target: { type: mongoose.Schema.Types.ObjectId, required: true }, // _id in `locations` or `f2_tourism_services`
    targetName: { type: String, required: true }, // denormalised for fast lists
    targetCategory: { type: String, enum: TARGET_CATEGORIES, required: true },

    rating: {
      type: Number,
      required: [true, 'Overall rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number (1–5)' }
    },
    aspects: {
      cleanliness: ratingField,
      safety: ratingField,
      value: ratingField,
      service: ratingField
    },
    title: { type: String, trim: true, maxlength: [100, 'Title cannot exceed 100 characters'] },
    comment: {
      type: String,
      required: [true, 'Please write a few words about your experience'],
      trim: true,
      minlength: [10, 'Review must be at least 10 characters'],
      maxlength: [1500, 'Review cannot exceed 1500 characters']
    },
    visitDate: Date,
    travellerType: { type: String, enum: TRAVELLER_TYPES },

    helpfulBy: { type: [mongoose.Schema.Types.ObjectId], default: [], select: false },
    helpfulCount: { type: Number, default: 0 },
    reports: { type: [reportSchema], default: [], select: false },
    reportCount: { type: Number, default: 0 },
    status: { type: String, enum: REVIEW_STATUSES, default: 'PUBLISHED', index: true },
    edited: { type: Boolean, default: false }
  },
  { timestamps: true, collection: 'f2_reviews' }
);

// One review per traveller per place/service
reviewSchema.index({ user: 1, targetType: 1, target: 1 }, { unique: true });
// Fast listing per target with different sorts
reviewSchema.index({ target: 1, status: 1, createdAt: -1 });
reviewSchema.index({ target: 1, status: 1, helpfulCount: -1 });
reviewSchema.index({ reportCount: -1, status: 1 });

export default mongoose.model('F2Review', reviewSchema);
