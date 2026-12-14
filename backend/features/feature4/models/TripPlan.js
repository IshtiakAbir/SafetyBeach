import mongoose from 'mongoose';

const money = { type: Number, required: true, min: 0 };

const tripPlanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  people: { type: Number, required: true, min: 1 },
  days: { type: Number, required: true, min: 1 },
  nights: { type: Number, required: true, min: 0 },
  rooms: { type: Number, required: true, min: 0 },
  budget: { type: Number, default: null, min: 0 },
  breakdown: { transport: money, accommodation: money, food: money, activities: money },
  total: money
}, { timestamps: true, collection: 'f4_trip_plans' });

export default mongoose.models.TripPlan || mongoose.model('TripPlan', tripPlanSchema);
