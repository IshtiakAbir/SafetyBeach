import mongoose from 'mongoose';

const routeEndpointSchema = new mongoose.Schema(
  {
    pointId: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'Point', trim: true },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 }
  },
  { _id: false }
);

const modeComparisonSchema = new mongoose.Schema(
  {
    mode: { type: String, required: true },
    label: { type: String, required: true },
    distanceKm: { type: Number, required: true },
    durationMins: { type: Number, required: true },
    durationFormatted: { type: String, required: true },
    recommended: { type: Boolean, default: false }
  },
  { _id: false }
);

/**
 * Saved Travel Distance & Journey Time Calculation Schema
 * Collection: f3_saved_routes (in cse471_db)
 */
const savedRouteCalculationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    origin: {
      type: routeEndpointSchema,
      required: true
    },
    destination: {
      type: routeEndpointSchema,
      required: true
    },
    travelMode: {
      type: String,
      enum: ['walking', 'bicycle', 'cng', 'motorbike', 'car', 'bus', 'speedboat'],
      default: 'cng'
    },
    trafficCondition: {
      type: String,
      enum: ['light', 'moderate', 'peak'],
      default: 'moderate'
    },
    straightLineDistanceKm: {
      type: Number,
      required: true
    },
    estimatedRoadDistanceKm: {
      type: Number,
      required: true
    },
    estimatedDurationMins: {
      type: Number,
      required: true
    },
    estimatedDurationFormatted: {
      type: String,
      required: true
    },
    bearingDegrees: {
      type: Number,
      default: 0
    },
    compassDirection: {
      type: String,
      default: 'N'
    },
    modeComparisons: {
      type: [modeComparisonSchema],
      default: []
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300
    },
    isFavorite: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    collection: 'f3_saved_routes'
  }
);

savedRouteCalculationSchema.index({ user: 1, createdAt: -1 });

const F3SavedRouteCalculation = mongoose.model('F3SavedRouteCalculation', savedRouteCalculationSchema);

export default F3SavedRouteCalculation;
