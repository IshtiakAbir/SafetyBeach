import mongoose from 'mongoose';

/**
 * Beach Facility Model — Feature 2 / Module 3
 * (Beach Facility Availability & Status Tracker)
 * Collection: f2_beach_facilities (in cse471_db)
 *
 * One document per physical facility on a beach: public toilet, changing
 * room, shower, drinking-water point or first-aid post. `status` is the
 * current availability shown to travellers. It is set by staff (admin) or
 * confirmed by traveller reports (see services/statusService.js).
 *
 * Not to be confused with Member 3's f3_facility_points (travel distance points).
 */

export const FACILITY_TYPES = ['TOILET', 'CHANGING_ROOM', 'SHOWER', 'DRINKING_WATER', 'FIRST_AID'];
export const FACILITY_STATUSES = ['AVAILABLE', 'LIMITED', 'OUT_OF_SERVICE', 'UNKNOWN'];
export const REPORTABLE_STATUSES = ['AVAILABLE', 'LIMITED', 'OUT_OF_SERVICE'];
export const ISSUE_TYPES = ['NO_WATER', 'DIRTY', 'LOCKED', 'BROKEN', 'LONG_QUEUE', 'NO_SUPPLIES', 'UNSTAFFED', 'OTHER'];
export const GENDERS = ['MALE', 'FEMALE', 'SEPARATE', 'UNISEX', 'FAMILY'];
export const STATUS_SOURCES = ['STAFF', 'TRAVELLERS', 'SYSTEM'];

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: FACILITY_STATUSES },
    source: { type: String, enum: STATUS_SOURCES },
    note: String,
    by: String,
    at: { type: Date, default: Date.now }
  },
  { _id: false }
);

const facilitySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true }, // e.g. LAB-WC-01
    name: { type: String, required: true, trim: true, maxlength: 120 },
    type: { type: String, enum: FACILITY_TYPES, required: true, index: true },

    // Beach in the shared `locations` collection
    beach: { type: mongoose.Schema.Types.ObjectId, ref: 'Location', index: true },
    beachSlug: { type: String, lowercase: true, trim: true, index: true },
    beachName: { type: String, trim: true },

    landmark: { type: String, trim: true, maxlength: 200 }, // "Behind lifeguard tower 2"
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
        validate: {
          validator: (v) => v.length === 2 && v[0] >= -180 && v[0] <= 180 && v[1] >= -90 && v[1] <= 90,
          message: 'coordinates must be [longitude, latitude]'
        }
      }
    },

    // Opening hours in Bangladesh time (Asia/Dhaka), "HH:MM" 24-hour
    is24Hours: { type: Boolean, default: false },
    opensAt: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, default: '06:00' },
    closesAt: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, default: '20:00' },

    fee: { type: Number, min: 0, default: 0 }, // BDT, 0 = free
    gender: { type: String, enum: GENDERS },
    wheelchairAccessible: { type: Boolean, default: false },
    capacity: { type: Number, min: 0 },
    managedBy: { type: String, trim: true },

    status: { type: String, enum: FACILITY_STATUSES, default: 'UNKNOWN', index: true },
    statusSource: { type: String, enum: STATUS_SOURCES, default: 'SYSTEM' },
    statusNote: { type: String, trim: true, maxlength: 300 },
    activeIssues: { type: [{ type: String, enum: ISSUE_TYPES }], default: [] },
    statusUpdatedAt: { type: Date, default: Date.now }, // last change OR confirmation
    statusChangedAt: { type: Date, default: Date.now }, // last time the status value changed
    lastStaffUpdateAt: Date,

    // An unconfirmed traveller report that disagrees with the current status
    pendingReport: {
      status: { type: String, enum: REPORTABLE_STATUSES },
      count: Number,
      at: Date
    },

    statusHistory: { type: [historySchema], default: [] }, // newest last, capped at 50
    isActive: { type: Boolean, default: true },
    isSample: { type: Boolean, default: false }
  },
  { timestamps: true, collection: 'f2_beach_facilities' }
);

facilitySchema.index({ location: '2dsphere' });
facilitySchema.index({ beach: 1, type: 1, status: 1 });

export default mongoose.model('F2BeachFacility', facilitySchema);
