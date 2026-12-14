import mongoose from 'mongoose';

export const ZONE_STATUSES = ['Safe', 'Caution', 'Dangerous', 'Restricted'];

const beachZoneSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  status: { type: String, required: true, enum: ZONE_STATUSES },
  latitude: { type: Number, required: true, min: -90, max: 90 },
  longitude: { type: Number, required: true, min: -180, max: 180 },
  radiusM: { type: Number, required: true, min: 25, max: 5000 },
  note: { type: String, trim: true, maxlength: 500, default: '' },
  isSample: { type: Boolean, default: false }
}, { timestamps: true, collection: 'f4_beach_zones' });

export default mongoose.models.BeachZone || mongoose.model('BeachZone', beachZoneSchema);
