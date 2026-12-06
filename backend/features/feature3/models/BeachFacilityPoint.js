import mongoose from 'mongoose';

/**
 * Beach Point & Nearby Tourist Facility Schema
 * Collection: f3_facility_points (in cse471_db)
 */
const beachFacilityPointSchema = new mongoose.Schema(
  {
    pointCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true
    },
    name: {
      type: String,
      required: [true, 'Point name is required'],
      trim: true,
      maxlength: 140
    },
    category: {
      type: String,
      required: true,
      enum: [
        'Beach',
        'Hotel',
        'Restaurant',
        'Tourist Attraction',
        'Hospital & Medical',
        'Transport Hub',
        'Emergency & Safety',
        'Facility & ATM'
      ],
      index: true
    },
    district: {
      type: String,
      default: "Cox's Bazar",
      trim: true
    },
    address: {
      type: String,
      default: '',
      trim: true
    },
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180
    },
    isIsland: {
      type: Boolean,
      default: false
    },
    facilitiesAvailable: [{ type: String, trim: true }],
    openHours: {
      type: String,
      default: '24 Hours',
      trim: true
    },
    notes: {
      type: String,
      default: '',
      trim: true
    },
    isCore: {
      type: Boolean,
      default: true
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'f3_facility_points'
  }
);

beachFacilityPointSchema.index({ category: 1, name: 1 });

const F3BeachFacilityPoint = mongoose.model('F3BeachFacilityPoint', beachFacilityPointSchema);

export default F3BeachFacilityPoint;
