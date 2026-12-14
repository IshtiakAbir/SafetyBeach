import mongoose from 'mongoose';

/**
 * Emergency Responder Model — Feature 2 (Member 2)
 * Collection: f2_emergency_responders (in cse471_db)
 *
 * Lifeguard posts, tourist police booths, hospitals/ambulances, coast guard
 * and fire stations. Each has a GeoJSON Point so we can find the nearest ones
 * to a traveller with a single $geoNear aggregation.
 */

export const RESPONDER_TYPES = ['LIFEGUARD', 'TOURIST_POLICE', 'AMBULANCE', 'COAST_GUARD', 'FIRE_SERVICE'];

const responderSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    type: { type: String, enum: RESPONDER_TYPES, required: true, index: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    area: { type: String, trim: true }, // e.g. "Kolatoli, Cox's Bazar"
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true } // [lng, lat]
    },
    available: { type: Boolean, default: true },
    isSample: { type: Boolean, default: false } // true for auto-seeded demo data
  },
  { timestamps: true, collection: 'f2_emergency_responders' }
);

responderSchema.index({ location: '2dsphere' });

export default mongoose.model('F2EmergencyResponder', responderSchema);
