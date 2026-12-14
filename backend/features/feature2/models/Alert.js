import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    location: { type: String, required: true, index: true },
    type: { type: String, enum: ['STORM', 'HEAVY_RAIN', 'HIGH_WIND', 'EXTREME_HEAT'] },
    severity: { type: String, enum: ['WARNING', 'DANGER'] },
    message: String,
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('F2Alert', alertSchema);
