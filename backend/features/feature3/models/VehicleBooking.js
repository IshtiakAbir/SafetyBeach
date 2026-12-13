import mongoose from 'mongoose';

const endpointSchema = new mongoose.Schema(
  {
    pointId: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'Point', trim: true },
    address: { type: String, default: '', trim: true },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 }
  },
  { _id: false }
);

const fareSchema = new mongoose.Schema(
  {
    baseFare: { type: Number, required: true },
    distanceFare: { type: Number, required: true },
    timeFare: { type: Number, required: true },
    nightSurcharge: { type: Number, default: 0 },
    subtotal: { type: Number, required: true },
    premiumDiscountPct: { type: Number, default: 0 },
    premiumDiscount: { type: Number, default: 0 },
    cancellationFee: { type: Number, default: 0 },
    total: { type: Number, required: true },
    currency: { type: String, default: 'BDT' }
  },
  { _id: false }
);

/**
 * Module 3 — Vehicle Booking Schema
 * Collection: f3_vehicle_bookings (in cse471_db)
 */
const vehicleBookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    bookingRef: { type: String, required: true, unique: true },
    vehicleType: {
      type: String,
      required: true,
      enum: ['cng', 'motorbike', 'sedan', 'suv', 'chander_gari', 'tourist_bus', 'speedboat']
    },
    vehicleLabel: { type: String, required: true },
    pickup: { type: endpointSchema, required: true },
    destination: { type: endpointSchema, required: true },
    pickupDate: { type: String, required: true }, // YYYY-MM-DD (Bangladesh time)
    pickupTime: { type: String, required: true }, // HH:mm (Bangladesh time)
    pickupDateTime: { type: Date, required: true, index: true },
    slotKey: { type: String, required: true, index: true }, // vehicleType|YYYY-MM-DD|HH
    passengers: { type: Number, min: 1, max: 25, default: 1 },
    contactPhone: { type: String, required: true, trim: true },
    notes: { type: String, default: '', trim: true, maxlength: 300 },
    route: {
      distanceKm: { type: Number, required: true },
      durationMins: { type: Number, required: true },
      straightLineDistanceKm: { type: Number, default: 0 },
      source: { type: String, enum: ['osrm', 'estimate'], default: 'estimate' },
      provider: { type: String, default: '' }
    },
    fare: { type: fareSchema, required: true },
    isPriority: { type: Boolean, default: false },
    membershipPlan: { type: String, default: null },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
      index: true
    },
    driver: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      vehiclePlate: { type: String, default: '' },
      assignedAt: { type: Date, default: null }
    },
    // Full status timeline: every change records WHO made it and WHY (pending → confirmed → cancelled)
    statusHistory: [
      {
        status: { type: String, enum: ['pending', 'confirmed', 'completed', 'cancelled'], required: true },
        by: { type: String, default: '' }, // e.g. "Alex (you)" or "SafetyBeach Dispatch"
        note: { type: String, default: '' }, // the reason for the change
        at: { type: Date, default: Date.now },
        _id: false
      }
    ],
    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: String, default: '' },
    cancellationReason: { type: String, default: '', maxlength: 200 }
  },
  { timestamps: true, collection: 'f3_vehicle_bookings' }
);

vehicleBookingSchema.index({ user: 1, pickupDateTime: -1 });
vehicleBookingSchema.index({ slotKey: 1, status: 1 });

const F3VehicleBooking = mongoose.model('F3VehicleBooking', vehicleBookingSchema);

export default F3VehicleBooking;
