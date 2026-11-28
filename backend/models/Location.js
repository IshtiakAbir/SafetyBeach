import mongoose from 'mongoose';

const { Schema, model } = mongoose;

/**
 * Shared Location Model — SafetyBeach
 * Collection: locations (in cse471_db)
 *
 * Shared resource for all 4 team members.
 * Do NOT create duplicate location schemas in feature folders.
 *
 * Categories: Beach | Hotel | Restaurant | Tourist Attraction
 */

const visitingInfoSchema = new Schema(
  {
    bestSeason: { type: String, default: '' },
    openingHours: { type: String, default: '' },
    entryFee: { type: String, default: '' },
    howToReach: { type: String, default: '' },
    tips: [{ type: String }],
  },
  { _id: false }
);

const locationSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Location name is required'],
      trim: true,
      maxlength: [120, 'Name cannot exceed 120 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ['Beach', 'Hotel', 'Restaurant', 'Tourist Attraction'],
        message: 'Category must be Beach, Hotel, Restaurant, or Tourist Attraction',
      },
    },
    shortDescription: {
      type: String,
      required: [true, 'Short description is required'],
      trim: true,
      maxlength: [300, 'Short description cannot exceed 300 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    district: {
      type: String,
      default: "Cox's Bazar",
      trim: true,
    },
    division: {
      type: String,
      default: 'Chittagong',
      trim: true,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    // Geographic coordinates — validated to Bangladesh coastal region bounds
    latitude: {
      type: Number,
      min: [-90, 'Latitude must be between -90 and 90'],
      max: [90, 'Latitude must be between -90 and 90'],
      default: null,
    },
    longitude: {
      type: Number,
      min: [-180, 'Longitude must be between -180 and 180'],
      max: [180, 'Longitude must be between -180 and 180'],
      default: null,
    },
    coverImage: {
      type: String,
      default: '',
    },
    gallery: [{ type: String }],
    tags: [{ type: String, lowercase: true, trim: true }],
    highlights: [{ type: String, trim: true }],
    visitingInformation: {
      type: visitingInfoSchema,
      default: () => ({}),
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: 'locations',
  }
);

// Indexes for performance
locationSchema.index({ category: 1, isActive: 1 });
locationSchema.index({ district: 1 });
locationSchema.index({ slug: 1 }, { unique: true });
// Text index for full-text search across name, description, tags
locationSchema.index(
  { name: 'text', shortDescription: 'text', district: 'text', tags: 'text' },
  { weights: { name: 10, shortDescription: 5, district: 3, tags: 2 }, name: 'location_text_search' }
);

const Location = model('Location', locationSchema);

export default Location;
