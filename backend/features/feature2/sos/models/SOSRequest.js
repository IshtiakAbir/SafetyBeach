import mongoose from 'mongoose';

/**
 * SOS Request Model — Feature 2 (Member 2)
 * Collection: f2_sos_requests (in cse471_db)
 *
 * One document per emergency raised by a traveller. Location is stored as a
 * GeoJSON Point so MongoDB can run geospatial queries ($geoNear / $near) on it.
 * NOTE: GeoJSON order is [longitude, latitude].
 */

export const EMERGENCY_TYPES = ['DROWNING', 'MEDICAL', 'INJURY', 'LOST', 'THEFT_ASSAULT', 'OTHER'];
export const SOS_STATUSES = ['PENDING', 'ACKNOWLEDGED', 'EN_ROUTE', 'RESOLVED', 'CANCELLED'];
export const ACTIVE_STATUSES = ['PENDING', 'ACKNOWLEDGED', 'EN_ROUTE'];

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number], // [lng, lat]
      required: true,
      validate: {
        validator: (v) =>
          Array.isArray(v) && v.length === 2 &&
          v[0] >= -180 && v[0] <= 180 && v[1] >= -90 && v[1] <= 90,
        message: 'Coordinates must be [longitude, latitude] within valid ranges'
      }
    }
  },
  { _id: false }
);

const locationPingSchema = new mongoose.Schema(
  {
    coordinates: { type: [Number], required: true }, // [lng, lat]
    accuracy: Number, // metres
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const notifiedResponderSchema = new mongoose.Schema(
  {
    responder: { type: mongoose.Schema.Types.ObjectId, ref: 'F2EmergencyResponder' },
    name: String,
    type: String,
    phone: String,
    distanceKm: Number,
    emailed: { type: Boolean, default: false }
  },
  { _id: false }
);

const timelineSchema = new mongoose.Schema(
  {
    status: { type: String, enum: SOS_STATUSES },
    note: String,
    by: String, // name of the user/responder who made the change
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const sosSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: { type: String, required: true },
    userEmail: String,
    contactPhone: { type: String, trim: true, maxlength: 20 },

    emergencyType: { type: String, enum: EMERGENCY_TYPES, default: 'OTHER' },
    message: { type: String, trim: true, maxlength: [500, 'Message cannot exceed 500 characters'] },
    peopleCount: { type: Number, min: 1, max: 50, default: 1 },

    location: { type: pointSchema, required: true },
    accuracy: Number, // metres, from the browser Geolocation API
    nearestPlace: { name: String, distanceKm: Number },
    locationHistory: { type: [locationPingSchema], default: [] },
    lastLocationAt: { type: Date, default: Date.now },

    status: { type: String, enum: SOS_STATUSES, default: 'PENDING', index: true },
    notifiedResponders: { type: [notifiedResponderSchema], default: [] },
    assignedResponder: {
      responder: { type: mongoose.Schema.Types.ObjectId, ref: 'F2EmergencyResponder' },
      name: String,
      phone: String
    },
    timeline: { type: [timelineSchema], default: [] },
    resolvedAt: Date
  },
  { timestamps: true, collection: 'f2_sos_requests' }
);

sosSchema.index({ location: '2dsphere' });
sosSchema.index({ status: 1, createdAt: -1 });

sosSchema.virtual('isActive').get(function () {
  return ACTIVE_STATUSES.includes(this.status);
});
sosSchema.set('toJSON', { virtuals: true });

export default mongoose.model('F2SOSRequest', sosSchema);
