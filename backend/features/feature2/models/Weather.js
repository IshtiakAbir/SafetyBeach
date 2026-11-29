import mongoose from 'mongoose';

const weatherSchema = new mongoose.Schema(
  {
    location: { type: String, required: true, index: true },
    temperature: { type: Number, required: true }, // °C
    condition: { type: String, default: 'Clear' },
    humidity: Number,
    windSpeed: Number, // km/h
    rainfall: { type: Number, default: 0 } // mm
  },
  { timestamps: true }
);

export default mongoose.model('F2Weather', weatherSchema);
