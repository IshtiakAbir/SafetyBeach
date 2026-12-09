import mongoose from 'mongoose';

/**
 * Tourism Service Model — Feature 2 / Module 4 (Rating & Review System)
 * Collection: f2_tourism_services (in cse471_db)
 *
 * "Other tourism services" that travellers can rate besides the places in the
 * shared `locations` collection: tour operators, boat/speedboat services,
 * surf schools, water-sports rentals, guides, beach photographers, transport…
 */
export const SERVICE_TYPES = [
  'TOUR_OPERATOR', 'BOAT_SERVICE', 'WATER_SPORTS', 'SURF_SCHOOL', 'TOUR_GUIDE', 'TRANSPORT', 'PHOTOGRAPHY', 'OTHER'
];

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9-]+$/ },
    serviceType: { type: String, enum: SERVICE_TYPES, required: true, index: true },
    shortDescription: { type: String, required: true, trim: true, maxlength: 300 },
    area: { type: String, trim: true },
    district: { type: String, default: "Cox's Bazar", trim: true },
    priceRange: { type: String, trim: true }, // e.g. "৳500–1,500 per person"
    contactPhone: { type: String, trim: true },
    coverImage: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true },
    isSample: { type: Boolean, default: false }
  },
  { timestamps: true, collection: 'f2_tourism_services' }
);

export default mongoose.model('F2TourismService', serviceSchema);
